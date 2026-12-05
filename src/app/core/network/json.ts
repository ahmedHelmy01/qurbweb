/**
 * The loose-JSON readers both flavors need. The Dart models read every field
 * defensively because `api/v1` is not consistent: a list can be bare, under
 * `data`, or under a feature wrapper, and a flag can be `true`, `1` or `"true"`.
 */
export type Json = Record<string, unknown>;

export const isRecord = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const asRecord = (value: unknown): Json => (isRecord(value) ? value : {});

export const asList = (value: unknown): Json[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

/** `{data: …}` envelope first, then the payload itself. */
export const root = (payload: unknown): Json => {
  const outer = asRecord(payload);
  return isRecord(outer['data']) ? outer['data'] : outer;
};

/**
 * Collection keys the live API names, in the same priority as the Dart
 * `findList`. `data` is last, so a named collection wins over the envelope.
 */
const LIST_ENVELOPES = [
  'logs',
  'sessions',
  'records',
  'transactions',
  'movements',
  'recent_transactions',
  'items',
  'notifications',
  'achievements',
  'templates',
  'dreams',
  'places',
  'subjects',
  'sport_types',
  'schedules',
  'sport_schedules',
  'data',
] as const;

/**
 * The first collection in `payload` — bare, under a named envelope, or one or
 * two wrappers deep (`{data: {children: […]}}`). This is the Dart `findList`
 * walk; reading only the top level made wrapped answers look empty.
 */
export const listAt = (payload: unknown, key?: string, depth = 3): Json[] => {
  if (Array.isArray(payload)) return payload.filter(isRecord);
  if (!isRecord(payload) || depth <= 0) return [];
  if (key) {
    const named = payload[key];
    if (Array.isArray(named)) return named.filter(isRecord);
  }
  for (const envelope of LIST_ENVELOPES) {
    const value = payload[envelope];
    if (Array.isArray(value)) return value.filter(isRecord);
  }
  for (const value of Object.values(payload)) {
    const rows = listAt(value, key, depth - 1);
    if (rows.length > 0) return rows;
  }
  return [];
};

export const str = (value: unknown, fallback = ''): string =>
  value === null || value === undefined || value === '' ? fallback : String(value);

export const num = (value: unknown, fallback = 0): number => {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = typeof value === 'number' ? value : Number(String(value));
  return Number.isFinite(parsed) ? parsed : fallback;
};

/** Counts, percents and ratios all normalize to 0..1. */
export const ratio = (value: unknown, fallback = 0): number => {
  const n = num(value, NaN);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(1, Math.max(0, n > 1 ? n / 100 : n));
};

export const opt = (value: unknown): string | null => (value ? str(value) : null);

export const optNum = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = num(value, NaN);
  return Number.isFinite(parsed) ? parsed : null;
};

export const boolish = (value: unknown): boolean =>
  value === true || value === 1 || value === '1' || value === 'true';

/** The first key that actually carries a value — the Dart models' `??` chains. */
export const pick = (row: Json, keys: readonly string[]): unknown => {
  for (const key of keys) if (row[key] !== undefined && row[key] !== null) return row[key];
  return undefined;
};

/** Done-detection shared by checklist rows, prayers, tasks and rewards (`childRowDone`). */
export const rowDone = (row: Json): boolean => {
  if (['done', 'is_done', 'completed', 'is_completed'].some((key) => boolish(row[key])))
    return true;
  const state = str(pick(row, ['status', 'state']))
    .toLowerCase()
    .trim();
  return state === 'done' || state === 'completed' || state === 'true' || state === '1';
};

/** `unwrapChild`: a nested `data`/`checklist`/`result` map merged into the root. */
export const mergeWrapper = (payload: unknown): Json => {
  const map = asRecord(payload);
  for (const key of ['data', 'checklist', 'result']) {
    if (!isRecord(map[key])) continue;
    return { ...map, ...Object.fromEntries(Object.entries(map[key]).filter(([k]) => !(k in map))) };
  }
  return map;
};

/** `childRowsOf`: the rows under `key`, tolerating every wrapper shape. */
export const rowsOf = (payload: unknown, key: string): Json[] => asList(mergeWrapper(payload)[key]);
