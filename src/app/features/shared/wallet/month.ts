import { QurbLang } from '../../../core/i18n/i18n.service';

/**
 * `allowance_month_picker.dart` helpers: the report is filtered server-side by
 * `?month=yyyy-MM`, so picking a month only changes the key that is read back.
 */

/** The `yyyy-MM` key for the month [date] falls in. */
export const monthKey = (date: Date): string => {
  const value = new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString();
  return value.slice(0, 7);
};

/** The last `months` months, newest first — shifting by index would break the year rollover. */
export function recentMonths(from: Date, months = 12): string[] {
  const out: string[] = [];
  for (let index = 0; index < months; index += 1) {
    out.push(monthKey(new Date(from.getFullYear(), from.getMonth() - index, 1)));
  }
  return out;
}

/** `monthLabel`: «نوفمبر 2026», in the language the app is reading. */
export function monthLabel(yyyyMm: string, lang: QurbLang): string {
  const at = Date.parse(`${yyyyMm}-01T00:00:00`);
  if (Number.isNaN(at)) return yyyyMm;
  return new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(at);
}
