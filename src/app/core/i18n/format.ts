import { I18nService } from './i18n.service';
import { LocaleKey, LocaleKeys } from './locale-keys';

const C = LocaleKeys.childApp;
const P = LocaleKeys.parentSessions;

/**
 * `hifz_format.dart` / `study_format.dart` parity: the server sends raw counts,
 * the user reads them with the locale's own unit wording.
 */

export const formatPages = (i18n: I18nService, pages: number): string =>
  i18n.t(LocaleKeys.parentSessions.pagesLabel, { pages: plain(pages) });

/** Whole and half hours get their own wording; the rest fall back to `{hours} س`. */
export function formatHours(i18n: I18nService, hours: number): string {
  const spelled: Record<string, LocaleKey> = {
    '0.5': LocaleKeys.parentSessions.hoursHalf,
    '1': LocaleKeys.parentSessions.hoursOne,
    '1.5': LocaleKeys.parentSessions.hoursOneHalf,
    '2': LocaleKeys.parentSessions.hoursTwo,
  };
  const key = spelled[String(hours)];
  if (key) return i18n.t(key, { hours: plain(hours) });
  return i18n.t(LocaleKeys.parentSessions.hoursUnit, { hours: plain(hours) });
}

export const hoursFromMinutes = (minutes: number): number => Math.round((minutes / 60) * 10) / 10;

/**
 * `sport_models.dart` `formatMinutes`: under an hour the count reads as minutes,
 * from an hour up it reads as hours — and a mix names both. Two hours keeps the
 * spelled-out wording the study screen uses, because that is what the Dart helper
 * reaches for before the generic `{hours} hours`.
 */
export function formatMinutes(i18n: I18nService, minutes: number): string {
  if (minutes < 60) return i18n.t(C.sportMinutes, { minutes: plain(Math.max(minutes, 0)) });
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const hourLabel =
    hours === 1
      ? i18n.t(LocaleKeys.parentHome.hour)
      : hours === 2
        ? i18n.t(C.studyDurationTwo)
        : i18n.t(P.hoursCount, { hours: plain(hours) });
  return rest === 0
    ? hourLabel
    : i18n.t(P.hoursAndMinutes, { hours: hourLabel, minutes: plain(rest) });
}

/** `allowance_models.dart` `formatMoney`: Latin digits, whole or one decimal. */
export const formatMoney = (i18n: I18nService, amount: number): string =>
  `${plain(amount)} ${i18n.t(LocaleKeys.parentWallet.currency)}`;

/** `3` not `3.0`, but `2.5` stays one decimal — exactly what Dart prints. */
const plain = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);
