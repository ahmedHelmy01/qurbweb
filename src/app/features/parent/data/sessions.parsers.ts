import { listAt, opt, pick, str } from '../../../core/network/json';

/**
 * `SportScheduleItem` — one recurring sport appointment the parent scheduled.
 * The aliases are the ones the Dart model reads, so whichever spelling the live
 * API answers with still lands on the row.
 */
export interface SportSchedule {
  readonly id: string;
  readonly sport: string;
  readonly emoji: string | null;
  readonly childId: string | null;
  readonly childName: string | null;
  /** The server's own day wording — never re-derived here. */
  readonly days: string | null;
  readonly time: string | null;
}

/** What the parent's sheet collects; `repeat_days` and `start_time` are the API's keys. */
export interface NewSchedule {
  readonly sportTypeId: string;
  readonly childId: string;
  readonly repeatDays: readonly string[];
  readonly startTime: string;
}

/** `dayLabel` is the reader's own wording for a day token — see `daysText`. */
export function parseSchedules(
  payload: unknown,
  dayLabel?: (token: string) => string,
): SportSchedule[] {
  return listAt(payload)
    .map<SportSchedule>((row) => {
      const child = row['child'];
      const nested = child && typeof child === 'object' ? (child as Record<string, unknown>) : {};
      return {
        id: str(pick(row, ['id', 'schedule_id']), ''),
        sport: str(pick(row, ['sport_type', 'sport', 'sport_type_name', 'name']), ''),
        emoji: opt(pick(row, ['emoji', 'icon'])),
        childId: opt(pick(row, ['child_id'])) ?? opt(nested['id']),
        childName: opt(pick(row, ['child_name'])) ?? opt(nested['name']),
        days: daysText(pick(row, ['days', 'schedule', 'week_days', 'repeat_days']), dayLabel),
        time: opt(pick(row, ['time', 'start_time', 'time_label'])),
      };
    })
    .filter((row) => row.id !== '');
}

/**
 * A single day is a word; a list is what the API stores, so it is joined for
 * reading. Each token goes through `dayLabel` first, which turns the codes the
 * client itself sends back into words — a server that already answers with
 * Arabic day names is left exactly as it wrote them.
 */
function daysText(value: unknown, dayLabel?: (token: string) => string): string | null {
  if (Array.isArray(value)) {
    return value.length === 0
      ? null
      : value.map((token) => dayLabel?.(String(token)) ?? String(token)).join('، ');
  }
  return opt(value);
}

/** Ids the API stores as integers arrive as integers; opaque ids stay strings. */
export const numeric = (value: string): string | number =>
  /^\d+$/.test(value) ? Number(value) : value;

/**
 * The catalogue id a picked name or id answers to — `subject_id` and
 * `sport_type_id` are the keys the API validates, so a chip never gets sent as
 * free text when the server knows its id. Null when nothing matches.
 */
export const optionIdFor = (
  options: readonly { readonly id: string; readonly name: string }[],
  picked: string,
): string | null => {
  const wanted = picked.trim();
  const found = options.find((option) => option.name === wanted || option.id === wanted);
  return found && found.id !== '' ? found.id : null;
};
