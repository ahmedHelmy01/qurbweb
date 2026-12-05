import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { formatMinutes, formatPages } from '../../../core/i18n/format';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { timeAgo } from '../../../core/i18n/time-ago';
import { ApiErrorType, ApiException } from '../../../core/network/api-exception';
import { ChildRepository } from './child.repository';
import { PendingOp, childOutbox, toServerOp } from './child-outbox';
import { ProgressKind } from './child-progress.parsers';

type Body = Record<string, unknown>;

/** One queued log, already turned into the words the card shows. */
export interface OutboxRow {
  readonly key: string;
  readonly icon: string;
  readonly label: string;
  readonly amount: string;
  readonly name: string;
  readonly when: string;
}

const C = LocaleKeys.childApp;
const ICONS: Record<ProgressKind, string> = { hifz: '📖', study: '🎒', sport: '💪' };
const TITLES: Record<ProgressKind, LocaleKey> = {
  hifz: C.hifzTitle,
  study: C.studyTitle,
  sport: C.sportTitle,
};
/// The body each ledger sends, and the field that names the thing being logged —
/// the same keys `ProgressStore.log` builds.
const NAMES: Record<ProgressKind, string> = {
  hifz: 'surah_name',
  study: 'subject',
  sport: 'sport',
};

/**
 * The offline outbox the app keeps in `child_outbox.dart`, plus the one call
 * that empties it: `POST api/v1/child/sync/batch`. Flutter replays the queue
 * through the normal endpoints and never uses that route; the web batches and
 * falls back to the same per-endpoint replay if the batch route refuses.
 */
@Injectable({ providedIn: 'root' })
export class ChildOutboxStore {
  private readonly repo = inject(ChildRepository);
  private readonly i18n = inject(I18nService);

  readonly pending = signal<PendingOp[]>(childOutbox.read());
  readonly flushing = signal(false);
  readonly note = signal<string | null>(null);

  readonly count = computed(() => this.pending().length);
  readonly rows = computed(() => this.pending().map((op, index) => this.row(op, index)));

  /**
   * Only a request the server never answered goes in the queue. A 422 the server
   * explained is shown and dropped — replaying it can only fail again, which is
   * where the Dart action layer over-queues.
   */
  queueFailure(kind: ProgressKind, body: Body, error: ApiException): boolean {
    if (!isRetryable(error)) return false;
    this.pending.set(childOutbox.enqueue(kind, body));
    this.note.set(this.i18n.t(LocaleKeys.childOutbox.queued));
    return true;
  }

  /** One trip for the whole queue; only a body the network swallowed stays stored. */
  async flush(): Promise<void> {
    const ops = this.pending();
    if (ops.length === 0 || this.flushing()) return;
    this.flushing.set(true);

    const batch = await this.repo.syncBatch(ops.map(toServerOp));
    // A batch refusal only says the op did not land. Re-sending it to the normal
    // endpoint is the only answer that tells a retry from a body the server will
    // never take — an explained refusal leaves the queue instead of sitting there.
    let kept: PendingOp[];
    let landed: number;
    if (!batch.ok && isRetryable(batch.error)) {
      kept = ops;
      landed = 0;
    } else if (!batch.ok) {
      const replayed = await this.replay(ops);
      kept = replayed.kept;
      landed = replayed.landed;
    } else {
      const refused = ops.filter((_, index) => batch.data.failed.includes(index));
      const replayed = await this.replay(refused);
      kept = replayed.kept;
      landed = ops.length - refused.length + replayed.landed;
    }

    this.pending.set(childOutbox.write(kept));
    this.note.set(this.noteFor(kept.length, landed));
    this.flushing.set(false);
  }

  /** The Flutter replay path: per endpoint, and only a swallowed request stays kept. */
  private async replay(ops: readonly PendingOp[]): Promise<{ kept: PendingOp[]; landed: number }> {
    const kept: PendingOp[] = [];
    let landed = 0;
    for (const op of ops) {
      const result = await this.repo.logProgress(op.kind, op.payload);
      if (result.ok) landed += 1;
      else if (isRetryable(result.error)) kept.push(op);
    }
    return { kept, landed };
  }

  private noteFor(left: number, landed: number): string | null {
    if (landed === 0) return this.i18n.t(LocaleKeys.childOutbox.flushError);
    const done = this.i18n.t(LocaleKeys.childOutbox.flushDone, { count: landed });
    return left === 0 ? done : `${done} — ${this.i18n.t(LocaleKeys.childOutbox.flushError)}`;
  }

  private row(op: PendingOp, index: number): OutboxRow {
    const amount = Number(op.payload[op.kind === 'hifz' ? 'pages' : 'minutes']);
    const name = op.payload[NAMES[op.kind]];
    return {
      key: `${op.queuedAt}-${index}`,
      icon: ICONS[op.kind],
      label: this.i18n.t(TITLES[op.kind]),
      amount: Number.isFinite(amount)
        ? op.kind === 'hifz'
          ? formatPages(this.i18n, amount)
          : formatMinutes(this.i18n, amount)
        : '',
      name: typeof name === 'string' ? name : '',
      when: timeAgo(op.queuedAt, this.i18n),
    };
  }
}

/** The server never answered (or fell over), so the same body can be tried again. */
export const isRetryable = (error: ApiException): boolean =>
  error.type === ApiErrorType.network ||
  error.type === ApiErrorType.timeout ||
  error.type === ApiErrorType.server;
