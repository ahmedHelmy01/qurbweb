import { Injectable, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { formatMinutes } from '../../../core/i18n/format';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../core/network/error-mapper';
import { LedgerAmount, LedgerCopy } from '../../../ui/ledger';
import { ProgressOption, ProgressRow } from '../../child/data/child.models';
import { ActiveChildStore } from './active-child.store';
import {
  DEFAULT_AMOUNT_INDEX,
  SESSION_AMOUNTS,
  SESSION_COPY,
  STUDY_AMOUNT_LABELS,
  LedgerTotals,
  SessionKind,
} from './sessions.copy';
import { SessionsRepository } from './sessions.repository';
import { numeric, optionIdFor } from './sessions.parsers';

const P = LocaleKeys.parentSessions;
const C = LocaleKeys.childApp;

/**
 * The active child's study and sport ledger. It answers the shared `LedgerPort`,
 * so `QLedgerCard` renders it exactly like the child's own screens. The server
 * stays the only source of numbers: nothing is tallied locally, the ledger is
 * re-read. Sessions are logged by the child, not here.
 */
@Injectable({ providedIn: 'root' })
export class SessionsStore {
  private readonly repo = inject(SessionsRepository);
  private readonly i18n = inject(I18nService);
  private readonly active = inject(ActiveChildStore);

  readonly kind = signal<SessionKind>('study');
  readonly rows = signal<ProgressRow[]>([]);
  readonly options = signal<ProgressOption[]>([]);
  readonly totals = signal<LedgerTotals>({ today: null, week: null, month: null, streak: null });
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  /** `client_uuid` is generated once per sheet and reused on retry, never per attempt. */
  private operationId = newOperationId();

  copy(): LedgerCopy {
    return SESSION_COPY[this.kind()];
  }

  amount(value: number): string {
    return formatMinutes(this.i18n, value);
  }

  amounts(): readonly LedgerAmount[] {
    const kind = this.kind();
    return SESSION_AMOUNTS[kind].map((value, index) => ({
      value,
      label: kind === 'study' ? this.i18n.t(STUDY_AMOUNT_LABELS[index]) : this.amount(value),
    }));
  }

  defaultAmount(): string {
    const kind = this.kind();
    return String(SESSION_AMOUNTS[kind][DEFAULT_AMOUNT_INDEX[kind]]);
  }

  rejectMessage(): string {
    return this.i18n.t(this.copy().rejected);
  }

  async load(kind: SessionKind): Promise<void> {
    const childId = this.active.activeId();
    this.kind.set(kind);
    if (!childId) return;
    this.loading.set(true);
    this.error.set(null);
    // A fresh read is a fresh state: the last save's toast is no longer news.
    this.notice.set(null);
    const [history, catalog] = await Promise.all([
      this.repo.history(kind, childId),
      kind === 'study' ? this.repo.subjects() : this.repo.sportTypes(),
    ]);
    if (history.ok) {
      this.rows.set(history.data.rows);
      this.totals.set({
        today: history.data.today,
        week: history.data.week,
        month: history.data.month,
        streak: history.data.streak,
      });
    } else {
      this.error.set(resolveMessage(history.error.message, this.i18n));
    }
    if (catalog.ok) this.options.set(catalog.data);
    this.loading.set(false);
  }

  /** `POST children/{id}/study|sports` — logged on the child's behalf. */
  async log(amount: number, name: string): Promise<boolean> {
    const childId = this.active.activeId();
    if (!childId) {
      this.error.set(this.i18n.t(P.selectChildError));
      return false;
    }
    this.busy.set(true);
    this.notice.set(null);
    const kind = this.kind();
    const result = await this.repo.log(kind, childId, {
      minutes: amount,
      occurred_at: new Date().toISOString(),
      client_uuid: this.operationId,
      ...this.target(kind, name),
    });
    this.busy.set(false);
    if (!result.ok) {
      this.error.set(resolveMessage(result.error.message, this.i18n));
      return false;
    }
    // The operation is closed: the next sheet gets a fresh idempotency id.
    this.operationId = newOperationId();
    await this.load(kind);
    this.notice.set(this.i18n.t(SESSION_COPY[kind].saved));
    return true;
  }

  async addOption(name: string): Promise<boolean> {
    const kind = this.kind();
    const result = await this.repo.addOption(kind, name);
    if (!result.ok) {
      this.error.set(resolveMessage(result.error.message, this.i18n));
      return false;
    }
    await this.load(kind);
    this.notice.set(this.i18n.t(SESSION_COPY[kind].added ?? C.studySubjectAdded, { name }));
    return true;
  }

  /**
   * The body the Dart client sends: the catalogue id when the pick is a known
   * subject or sport, the raw name only as the fallback for a preset with no id.
   */
  private target(kind: SessionKind, name: string): Record<string, unknown> {
    const id = optionIdFor(this.options(), name);
    if (kind === 'study') {
      return id === null ? { subject: name } : { subject_id: numeric(id) };
    }
    return id === null ? { sport: name } : { sport_type_id: numeric(id) };
  }
}

const newOperationId = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `op-${Date.now().toString(36)}-${Math.random()}`;
