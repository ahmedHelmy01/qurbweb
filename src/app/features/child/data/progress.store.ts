import { Injectable, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { formatMinutes, formatPages } from '../../../core/i18n/format';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../core/network/error-mapper';
import { LedgerCopy } from '../../../ui/ledger';
import { ChildRepository } from './child.repository';
import { ChildOutboxStore } from './child-outbox.store';
import { ProgressKind } from './child-progress.parsers';
import { ProgressOption, ProgressRow } from './child.models';

const C = LocaleKeys.childApp;

/**
 * Every string a progress screen says, ported from the matching Dart screen. The
 * parent's on-behalf logs answer the same shape with `parent_sessions.*` keys, so
 * both flavors share `QLedgerLog` and `QLedgerCard`.
 */
export type ProgressCopy = LedgerCopy;

export const PROGRESS_COPY: Record<ProgressKind, ProgressCopy> = {
  hifz: {
    title: C.hifzTitle,
    question: C.hifzPagesQuestion,
    picker: null,
    today: C.hifzSavedToday,
    week: C.sportLastWeek,
    month: C.sportMonthTotal,
    recent: C.hifzRecentTitle,
    empty: C.hifzEmpty,
    saved: C.hifzLogOk,
    saveBtn: C.hifzSaveBtn,
    nameHint: C.hifzSurahHint,
    rejected: C.hifzNameRequired,
    addTitle: null,
    added: null,
    fallback: C.funHifzTitle,
    streak: C.hifzStreakBadge,
  },
  study: {
    title: C.studyTitle,
    question: C.studyHoursQuestion,
    picker: C.studyWhatSubject,
    today: C.studyTodayLabel,
    week: C.sportLastWeek,
    month: C.sportMonthTotal,
    recent: C.studyRecentTitle,
    empty: C.studyEmpty,
    saved: C.studyLogOk,
    saveBtn: C.studySaveBtn,
    nameHint: C.studyNameHint,
    rejected: C.studySelectFirst,
    addTitle: C.studyAddTitle,
    added: C.studySubjectAdded,
    fallback: C.studyDefaultEntry,
    streak: C.hifzStreakBadge,
  },
  sport: {
    title: C.sportTitle,
    question: LocaleKeys.parentSessions.durationLabel,
    picker: C.sportWhatPlayed,
    today: C.sportToday,
    week: C.sportLastWeek,
    month: C.sportMonthTotal,
    recent: C.sportRecentTitle,
    empty: C.sportEmpty,
    saved: C.sportLogOk,
    saveBtn: C.sportSaveBtn,
    nameHint: C.sportNameHint,
    rejected: C.sportSelectFirst,
    addTitle: C.sportAddTitle,
    added: C.sportAdded,
    fallback: C.sportDefaultEntry,
    streak: C.hifzStreakBadge,
  },
};

/// Chip values are what the endpoint receives: hifz sends pages, study sends
/// minutes converted from the hour labels, sport sends minutes directly.
const AMOUNTS: Record<ProgressKind, readonly number[]> = {
  hifz: [1, 2, 3, 4],
  study: [30, 60, 90, 120],
  sport: [10, 20, 30, 45, 60],
};

/** The chip each Dart sheet pre-selects: 1 page, 1 hour, 30 minutes. */
const DEFAULT_INDEX: Record<ProgressKind, number> = { hifz: 0, study: 1, sport: 2 };

const STUDY_LABELS: readonly LocaleKey[] = [
  C.studyDurationHalf,
  C.studyDurationOne,
  C.studyDurationOneHalf,
  C.studyDurationTwo,
];

/**
 * The live endpoints validate the catalog id (`subject_id` / `sport_type_id`)
 * and answer 422 "field required" when only the name arrives. The name stays as
 * a last resort for a catalog row the server returned without an id.
 */
export function progressLogBody(
  kind: ProgressKind,
  amount: number,
  name: string,
  optionId = '',
): Record<string, unknown> {
  if (kind === 'hifz') {
    return { pages: amount, type: 'new', ...(name ? { surah_name: name } : {}) };
  }
  const body: Record<string, unknown> = { minutes: amount };
  if (optionId !== '') {
    body[kind === 'study' ? 'subject_id' : 'sport_type_id'] =
      /^\d+$/.test(optionId) ? Number(optionId) : optionId;
  } else if (name !== '') {
    body[kind === 'study' ? 'subject' : 'sport_type'] = name;
  }
  return body;
}

/**
 * One store for the three child ledgers. The server stays the only source of
 * numbers: a log never flips a total locally, the screen re-reads the history.
 */
@Injectable({ providedIn: 'root' })
export class ProgressStore {
  private readonly repo = inject(ChildRepository);
  private readonly outbox = inject(ChildOutboxStore);
  private readonly i18n = inject(I18nService);

  readonly kind = signal<ProgressKind>('hifz');
  readonly rows = signal<ProgressRow[]>([]);
  readonly options = signal<ProgressOption[]>([]);
  readonly totals = signal<{
    today: number | null;
    week: number | null;
    month: number | null;
    streak: number | null;
  }>({
    today: null,
    week: null,
    month: null,
    streak: null,
  });
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly copy = () => PROGRESS_COPY[this.kind()];

  /** The Dart screen's own refusal string for the ledger on screen. */
  rejectMessage(): string {
    return this.i18n.t(this.copy().rejected);
  }

  /** Counts are shown with the locale's unit wording, never bare digits. */
  amount(value: number): string {
    return this.kind() === 'hifz' ? formatPages(this.i18n, value) : formatMinutes(this.i18n, value);
  }

  /** Chip captions: study reuses the Flutter hour labels, the rest are units. */
  amounts(): { value: number; label: string }[] {
    const kind = this.kind();
    return AMOUNTS[kind].map((value, index) => ({
      value,
      label: kind === 'study' ? this.i18n.t(STUDY_LABELS[index]) : this.amount(value),
    }));
  }

  /** What the Dart sheet pre-selects: 1 page, 1 hour, 30 minutes. */
  defaultAmount(): string {
    return String(AMOUNTS[this.kind()][DEFAULT_INDEX[this.kind()]]);
  }

  async load(kind: ProgressKind): Promise<void> {
    this.kind.set(kind);
    this.loading.set(true);
    this.error.set(null);
    // A fresh read is a fresh state: the last save's toast is no longer news.
    this.notice.set(null);
    const [history, picked] = await Promise.all([
      this.repo.progress(kind),
      this.repo.options(kind),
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
    if (picked.ok) this.options.set(picked.data);
    this.loading.set(false);
  }

  /** `pages`/`minutes` plus the catalog id — the shape the live server validates. */
  async log(amount: number, name: string, optionId = ''): Promise<boolean> {
    const kind = this.kind();
    this.busy.set(true);
    this.notice.set(null);
    const body = progressLogBody(kind, amount, name, optionId);

    const result = await this.repo.logProgress(kind, body);
    this.busy.set(false);
    if (!result.ok) {
      this.error.set(resolveMessage(result.error.message, this.i18n));
      // The app's own rule: a log the network swallowed is kept on the device.
      if (this.outbox.queueFailure(kind, body, result.error)) {
        this.notice.set(this.i18n.t(LocaleKeys.childOutbox.queued));
      }
      return false;
    }
    await this.load(kind);
    this.notice.set(this.i18n.t(PROGRESS_COPY[kind].saved));
    // A log that landed proves the connection is back — empty the queue on it.
    if (this.outbox.count() > 0) void this.outbox.flush();
    return true;
  }

  /** A new subject / sport type is stored by the server, then re-read. */
  async addOption(name: string): Promise<boolean> {
    const kind = this.kind();
    if (kind === 'hifz') return false;
    const result = await this.repo.addOption(kind, name, null);
    if (!result.ok) {
      this.error.set(resolveMessage(result.error.message, this.i18n));
      return false;
    }
    await this.load(kind);
    this.notice.set(this.i18n.t(PROGRESS_COPY[kind].added ?? C.studySubjectAdded, { name }));
    return true;
  }
}
