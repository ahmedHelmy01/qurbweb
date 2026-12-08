import {
  Json,
  asList,
  isRecord,
  listAt,
  num,
  opt,
  pick,
  root,
  str,
} from '../../../../core/network/json';
import { isSafeEmail, safeUrl } from '../../../../core/security/sanitizer';

/**
 * What the support screen reads. `app-config` answers `{config: {…}}` on the live
 * server and the help screen only ever touches these four fields
 * (`help_support_screen.dart:53-56`); the rest of the payload — `min_supported_version`,
 * `changelog`, `force_update` — belongs to the update flow, which the web does not run.
 */
export interface SupportConfig {
  readonly whatsapp: string;
  readonly email: string;
  readonly phone: string;
  readonly latestVersion: string | null;
  readonly homeRadiusM: number;
}

export const EMPTY_CONFIG: SupportConfig = {
  whatsapp: '',
  email: '',
  phone: '',
  latestVersion: null,
  homeRadiusM: 150,
};

/** The envelope is `{config: …}` on the live server; `{data: …}` is also accepted. */
export function parseAppConfig(payload: unknown): SupportConfig {
  const outer = root(payload);
  const holder: Json = isRecord(outer['config']) ? outer['config'] : outer;
  const radius = num(pick(holder, ['home_radius_m']), 150);
  return {
    whatsapp: str(pick(holder, ['support_whatsapp', 'whatsapp'])),
    email: str(pick(holder, ['support_email', 'email'])),
    phone: str(pick(holder, ['support_phone', 'phone'])),
    latestVersion: opt(pick(holder, ['latest_version'])),
    homeRadiusM: radius > 0 ? radius : 150,
  };
}

/** One question as the server wrote it: the Arabic pair first, then any language. */
export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

/** `ServerFaqList`: rows under `faqs`, or whatever list the envelope carries. */
export function parseFaqs(payload: unknown): FaqItem[] {
  const holder = root(payload);
  const rows = asList(holder['faqs']);
  return (rows.length > 0 ? rows : listAt(holder)).map(faqRow);
}

const faqRow = (row: Json): FaqItem => ({
  question: str(pick(row, ['question_ar', 'question']), ''),
  answer: str(pick(row, ['answer_ar', 'answer']), ''),
});

/**
 * The three contact links, built exactly like `HelpSupportScreen` does
 * (`help_support_screen.dart:106-160`): a leading `0` becomes Egypt's `2` country
 * code, a mailto wears the address, and a tel keeps only digits and `+`. An empty
 * field has no href at all — the tile then prints what the app would have toasted.
 * Every link still passes `isSafeUrl`, so a config carrying `javascript:` can
 * never reach the anchor (the server must validate too — this is defense in depth).
 */
export function whatsappHref(raw: string): string | null {
  const digits = raw.replace(/[^0-9]/g, '');
  const number = digits.startsWith('0') ? `2${digits}` : digits;
  return number === '' ? null : safeUrl(`https://wa.me/${number}`);
}

export const emailHref = (raw: string): string | null => {
  const email = raw.trim();
  return email === '' || !isSafeEmail(email) ? null : safeUrl(`mailto:${email}`);
};

export const phoneHref = (raw: string): string | null => {
  const dial = raw.replace(/[^0-9+]/g, '');
  return dial === '' ? null : safeUrl(`tel:${dial}`);
};

/**
 * Today's five prayer windows, as the server writes them. `sunrise` travels in the
 * same payload but is not a prayer, so it is not read — the chips only ever ask for
 * these five keys. A missing or unparseable value stays `null` and prints no clock.
 */
export interface PrayerTimes {
  readonly fajr: string | null;
  readonly dhuhr: string | null;
  readonly asr: string | null;
  readonly maghrib: string | null;
  readonly isha: string | null;
}

export const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

/**
 * `prayer-times` was probed behind auth and never answered anonymously, so both
 * shapes it could plausibly use are read: the times flat in the envelope, or
 * nested one level under `prayer_times` / `times`.
 */
export function parsePrayerTimes(payload: unknown): PrayerTimes {
  const outer = root(payload);
  const nested = [outer['prayer_times'], outer['times']].find(isRecord);
  const holder: Json = nested ?? outer;
  return {
    fajr: clockOf(pick(holder, ['fajr'])),
    dhuhr: clockOf(pick(holder, ['dhuhr'])),
    asr: clockOf(pick(holder, ['asr'])),
    maghrib: clockOf(pick(holder, ['maghrib'])),
    isha: clockOf(pick(holder, ['isha'])),
  };
}

/** `05:12`, `5:12:30` or a full `…T05:12:00+02:00` all reduce to `HH:MM`; anything else is nothing. */
function clockOf(value: unknown): string | null {
  const raw = typeof value === 'string' ? value.trim() : '';
  const hours = raw.includes('T') ? (raw.split('T')[1] ?? '') : raw;
  const match = /^(\d{1,2}):(\d{2})/.exec(hours);
  return match ? `${match[1]}:${match[2]}` : null;
}

/** The five stars the dialog offers, with the hint each band prints. */
export type RatingHint = 'select' | 'improve' | 'thanks';

export const ratingHint = (stars: number): RatingHint =>
  stars === 0 ? 'select' : stars >= 4 ? 'thanks' : 'improve';

/**
 * `app_version` is required by the backend — it separates store builds — so the
 * rating carries the web build's own version. The web has no store listing, hence
 * no redirect after the POST.
 */
export const WEB_APP_VERSION = '1.0.0';

export const ratingBody = (stars: number, comment: string): Json => ({
  stars,
  app_version: WEB_APP_VERSION,
  ...(comment === '' ? {} : { comment }),
});

/** `GET /quran-surahs` -> `{ surahs: [{ number, name, ayah_count }] }` (114 surahs). */
export interface QuranSurah {
  readonly number: number;
  readonly name: string;
  readonly ayahCount: number;
}

export function parseQuranSurahs(payload: unknown): QuranSurah[] {
  const holder = root(payload);
  const rows = asList(holder['surahs']);
  const list = rows.length > 0 ? rows : listAt(payload);
  return list
    .map((row) => ({
      number: num(pick(row, ['number', 'id'])),
      name: str(pick(row, ['name', 'surah_name', 'title'])),
      ayahCount: num(pick(row, ['ayah_count', 'ayahs'])),
    }))
    .filter((surah) => surah.name !== '');
}
