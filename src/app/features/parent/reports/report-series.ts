import { ChildReport, Report, ReportDay } from '../data/parent.models';

/**
 * The weekly strip maths from `report_parsers.dart`, re-expressed over the
 * already-parsed day rows: the server sends counts, the bars need 0..1.
 */

export type SeriesKey = 'prayers' | 'hifz' | 'study' | 'completion';

/** `_normalizeWeek`: ratios stay, counts scale to the week's peak, percents /100. */
export function normalizeWeek(values: number[]): number[] {
  const peak = values.reduce((max, value) => (value > max ? value : max), 0);
  const scaled = values.map((value) =>
    peak <= 1 ? clamp(value) : peak <= 10 ? clamp(value / peak) : clamp(value / 100),
  );
  while (scaled.length < 7) scaled.push(0);
  return scaled.slice(0, 7);
}

const dayValue = (day: ReportDay, key: SeriesKey): number => {
  switch (key) {
    case 'prayers':
      return day.prayersTotal > 0 ? day.prayersDone / day.prayersTotal : 0;
    case 'hifz':
      return day.hifzPages;
    case 'study':
      return day.studyMinutes;
    case 'completion':
      return day.completion;
  }
};

/** One 7-bar series for the family aggregate (`days`), not per child. */
export const weekSeries = (report: Report, key: SeriesKey): number[] =>
  normalizeWeek(report.days.map((day) => dayValue(day, key)));

/** `sumChildTotals`: a field read from every child's own `totals`. */
export function sumTotals(report: Report, keys: string[]): number {
  return report.children.reduce((sum, child) => sum + childTotal(child, keys), 0);
}

/** One child's `totals` entry, first key that exists — the Dart `break` rule. */
export function childTotal(child: ChildReport, keys: string[]): number {
  for (const key of keys) {
    const value = child.totals[key];
    if (value !== undefined) return value;
  }
  return 0;
}

/** `avgCompletion`: the mean of the children's `averages.completion_percent`. */
export const avgCompletion = (report: Report): number | null => {
  if (report.children.length === 0) return null;
  const total = report.children.reduce((sum, child) => sum + child.averages, 0);
  return clamp(total / report.children.length);
};

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
