import { LocaleKey, LocaleKeys } from './locale-keys';
import { I18nService } from './i18n.service';

/**
 * The web twin of the Flutter `timeAgo()` helper: the server sends an ISO
 * timestamp and the client renders «منذ ٥ دقائق». Nothing is invented when the
 * payload has no date, so the caller sees the same empty marker everywhere.
 */
export function timeAgo(iso: string | null | undefined, i18n: I18nService): string {
  const at = iso ? Date.parse(iso) : Number.NaN;
  if (Number.isNaN(at)) return '—';
  const minutes = Math.round((Date.now() - at) / 60_000);
  if (minutes < 1) return i18n.t(LocaleKeys.common.timeNow);
  if (minutes < 60) return ago(i18n, LocaleKeys.common.timeMinutes, minutes);
  const hours = Math.round(minutes / 60);
  if (hours < 24) return ago(i18n, LocaleKeys.common.timeHours, hours);
  return ago(i18n, LocaleKeys.common.timeDays, Math.round(hours / 24));
}

function ago(i18n: I18nService, unit: LocaleKey, count: number): string {
  return i18n.t(LocaleKeys.common.timeAgo, { time: i18n.t(unit, { count }) });
}

/** `13:45` in the browser's own calendar, for the rows that need a clock time. */
export function clockTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return '—';
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(at);
}
