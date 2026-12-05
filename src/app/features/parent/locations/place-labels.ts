import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';

/** The six `parent_location.place_*` labels the server's `label` enum maps to. */
export const PLACE_LABELS: readonly [string, LocaleKey][] = [
  ['home', LocaleKeys.parentLocation.placeHome],
  ['school', LocaleKeys.parentLocation.placeSchool],
  ['mosque', LocaleKeys.parentLocation.placeMosque],
  ['club', LocaleKeys.parentLocation.placeClub],
  ['work', LocaleKeys.parentLocation.placeWork],
  ['other', LocaleKeys.parentLocation.placeOther],
];

/** The list tile's emoji — the same five the Flutter card shows, else 📍. */
export const placeEmoji = (label: string): string =>
  ({ home: '🏠', school: '🏫', mosque: '🕌', club: '⚽', work: '🏢' })[label] ?? '📍';

/** A `LocaleKey`, so the template can translate it and follow the language switch. */
export const placeLabelKey = (label: string): LocaleKey =>
  PLACE_LABELS.find(([key]) => key === label)?.[1] ?? LocaleKeys.parentLocation.placeOther;
