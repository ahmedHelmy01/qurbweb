import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { LedgerCopy } from '../../../ui/ledger';
import { ProgressKind } from '../../child/data/child-progress.parsers';

/** The parent's ledger screen — the child's three tabs, minus hifz, read-only. */
export type SessionKind = Extract<ProgressKind, 'study' | 'sport'>;

/** What the parent's schedule sheet collects; `repeat_days` holds the API's day codes. */
export interface ScheduleDraft {
  readonly sport: string;
  readonly days: readonly string[];
  readonly time: string;
}

/** One repeat-day chip: the label the parent reads, the code the API answers to. */
export interface DayChip {
  readonly code: string;
  readonly label: string;
}

/** The server's own totals; `null` prints a dash, never a re-summed guess. */
export interface LedgerTotals {
  readonly today: number | null;
  readonly week: number | null;
  readonly month: number | null;
  readonly streak: number | null;
}

const P = LocaleKeys.parentSessions;
const C = LocaleKeys.childApp;

/**
 * Every string the parent's ledger screen reads. The shape is the shared
 * `LedgerCopy`, so the same card that renders the child's ledgers renders
 * the parent's read-only view.
 */
export const SESSION_COPY: Record<'study' | 'sport', LedgerCopy> = {
  study: {
    title: LocaleKeys.parentStudy.title,
    // The Dart sheet asks for hours and converts; the chips carry minutes.
    question: P.hoursHint,
    picker: P.subjectLabel,
    today: C.studyTodayLabel,
    week: C.sportLastWeek,
    month: C.sportMonthTotal,
    recent: C.studyRecentTitle,
    empty: P.noStudyYet,
    saved: P.activityLogged,
    saveBtn: P.logStudyBtn,
    nameHint: C.studyNameHint,
    rejected: P.selectSubjectError,
    addTitle: C.studyAddTitle,
    added: C.studySubjectAdded,
    fallback: C.studyDefaultEntry,
    streak: LocaleKeys.parentHifz.streak,
  },
  sport: {
    title: P.logSportTitle,
    question: P.durationLabel,
    picker: P.sportLabel,
    today: C.sportToday,
    week: C.sportLastWeek,
    month: C.sportMonthTotal,
    recent: C.sportRecentTitle,
    empty: P.noSportYet,
    saved: P.activityLogged,
    saveBtn: P.logSportBtn,
    nameHint: C.sportNameHint,
    rejected: P.selectSportError,
    addTitle: C.sportAddTitle,
    added: C.sportAdded,
    fallback: C.sportDefaultEntry,
    streak: LocaleKeys.parentHifz.streak,
  },
};

/// The minutes the parent's sheet offers — the same values the Dart sheets' hour
/// input converts to, so both clients send the identical body.
export const SESSION_AMOUNTS: Record<'study' | 'sport', readonly number[]> = {
  study: [30, 60, 90, 120],
  sport: [10, 20, 30, 45, 60],
};

/** One hour studied, 30 minutes played — what each Dart sheet pre-selects. */
export const DEFAULT_AMOUNT_INDEX: Record<'study' | 'sport', number> = { study: 1, sport: 2 };

export const STUDY_AMOUNT_LABELS: readonly LocaleKey[] = [
  C.studyDurationHalf,
  C.studyDurationOne,
  C.studyDurationOneHalf,
  C.studyDurationTwo,
];

/// The values the schedule API accepts in `repeat_days`, in chip order (Sat first).
///
/// The backend rejected the Arabic labels, the PHP `day_of_week` numbers and the
/// full English names, so the short English abbreviations are what the client
/// sends. `docs/backend-gaps.md` asks the server to pin this vocabulary down.
export const DAY_CODES = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'] as const;

export const DAY_LABELS: readonly LocaleKey[] = [
  C.daySat,
  C.daySun,
  C.dayMon,
  C.dayTue,
  C.dayWed,
  C.dayThu,
  C.dayFri,
];
