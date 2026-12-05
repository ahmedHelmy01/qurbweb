import { Json, asList, listAt, num, optNum, pick, root, str } from '../../../core/network/json';
import { ProgressOption, ProgressRow, ProgressUnit } from './child.models';

/** The three ledgers the child writes into itself. */
export type ProgressKind = 'hifz' | 'study' | 'sport';

export const unitOf = (kind: ProgressKind): ProgressUnit => (kind === 'hifz' ? 'pages' : 'min');

interface KindKeys {
  readonly amount: readonly string[];
  readonly title: readonly string[];
  readonly today: readonly string[];
  readonly week: readonly string[];
  readonly month: readonly string[];
  readonly defaultEmoji: string;
}

/// Key aliases copied from the Dart models (`hifz_models.dart`,
/// `study_models.dart`, `sport_models.dart`) so either spelling of the live
/// payload parses.
const KEYS: Record<ProgressKind, KindKeys> = {
  hifz: {
    amount: ['pages', 'page_count', 'amount'],
    title: ['surah_name', 'surah', 'title', 'name'],
    today: ['today_pages', 'pages_today', 'today'],
    week: ['week_pages', 'pages_week', 'week'],
    month: ['month_pages', 'pages_month', 'month'],
    defaultEmoji: '📖',
  },
  study: {
    amount: ['duration_minutes', 'minutes', 'duration'],
    title: ['subject_name', 'subject', 'title', 'name'],
    today: ['today_minutes', 'minutes_today', 'today'],
    week: ['week_minutes', 'minutes_week', 'week'],
    month: ['month_minutes', 'minutes_month', 'month'],
    defaultEmoji: '📚',
  },
  sport: {
    amount: ['duration_minutes', 'minutes', 'duration'],
    title: ['sport_type_name', 'sport_name', 'sport_type', 'sport', 'name'],
    today: ['today_minutes', 'minutes_today', 'today'],
    week: ['week_minutes', 'minutes_week', 'week'],
    month: ['month_minutes', 'minutes_month', 'month'],
    defaultEmoji: '⚽',
  },
};

const WHEN = ['logged_at', 'occurred_at', 'studied_at', 'performed_at', 'created_at', 'date', 'at'];

export interface ProgressHistory {
  readonly rows: ProgressRow[];
  readonly today: number | null;
  readonly week: number | null;
  readonly month: number | null;
  readonly streak: number | null;
  readonly unit: ProgressUnit;
}

/** `{ logs, totals }`, a bare list, or a bare `{ data: [...] }` — all three read. */
export function parseProgressHistory(kind: ProgressKind): (payload: unknown) => ProgressHistory {
  return (payload: unknown): ProgressHistory => {
    const holder = root(payload);
    const totals = asRecordOf(holder['totals'] ?? holder['summary']);
    const unit = unitOf(kind);
    const rows = rowsOf(holder, kind).map<ProgressRow>((row) => {
      const kindName = str(pick(row, ['kind', 'type', 'entry_type']), 'new');
      return {
        id: str(pick(row, ['id', 'session_id']), ''),
        title: str(pick(row, KEYS[kind].title), ''),
        emoji: pick(row, ['emoji', 'icon_emoji', 'icon'])
          ? str(pick(row, ['emoji', 'icon_emoji', 'icon']))
          : KEYS[kind].defaultEmoji,
        amount: num(pick(row, KEYS[kind].amount)),
        unit,
        kind: kindName === 'review' ? 'review' : 'new',
        createdAt: pick(row, WHEN) ? str(pick(row, WHEN)) : null,
      };
    });
    return {
      rows: rows.sort(byNewest),
      today: totalOf(totals, KEYS[kind].today),
      week: totalOf(totals, KEYS[kind].week),
      month: totalOf(totals, KEYS[kind].month),
      streak: optNum(pick(totals, ['current_streak', 'streak'])),
      unit,
    };
  };
}

/// `id | name | emoji` — the same aliases `SubjectItem.listFrom` and
/// `SportTypeItem.listFrom` read; an unnamed row is not a usable option.
export function parseProgressOptions(payload: unknown): ProgressOption[] {
  return listAt(payload)
    .map<ProgressOption>((row) => ({
      id: str(pick(row, ['id', 'subject_id', 'sport_type_id']), ''),
      name: str(pick(row, ['name', 'sport_type_name', 'title', 'subject']), ''),
      emoji: pick(row, ['emoji', 'icon']) ? str(pick(row, ['emoji', 'icon'])) : null,
    }))
    .filter((option) => option.name !== '');
}

const rowsOf = (holder: Json, kind: ProgressKind): Json[] => {
  const key = kind === 'hifz' ? ['logs', 'sessions', 'records'] : ['logs', 'sessions'];
  for (const name of key) {
    if (Array.isArray(holder[name])) return asList(holder[name]);
  }
  return Array.isArray(holder['data']) ? asList(holder['data']) : asList(holder);
};

const asRecordOf = (value: unknown): Json =>
  value && typeof value === 'object' ? (value as Json) : {};

/** `null` when the server stayed quiet — the screen shows a dash, never a guess. */
const totalOf = (totals: Json, keys: readonly string[]): number | null =>
  pick(totals, [...keys]) === undefined ? null : num(pick(totals, [...keys]));

const byNewest = (a: ProgressRow, b: ProgressRow): number =>
  (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
