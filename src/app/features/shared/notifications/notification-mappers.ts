import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';

/**
 * The one copy of `notification_mappers.dart`: the parent list, the child list
 * and the home feed all read category → filter/emoji/colour from here, so a new
 * server category only ever needs one edit.
 */

/** Stable filter ids — filtering compares these, never translated chip text. */
export const NOTIFICATION_FILTERS: readonly string[] = [
  'all',
  'prayer',
  'hifz',
  'study',
  'location',
];

const FILTER_BY_CATEGORY: Record<string, string> = {
  prayer: 'prayer',
  prayers: 'prayer',
  hifz: 'hifz',
  memorization: 'hifz',
  study: 'study',
  task: 'study',
  tasks: 'study',
  location: 'location',
  geofence: 'location',
};

/** `null` for a category with no filter — such rows only show under `all`. */
export const filterKeyOf = (category: string | null): string | null =>
  FILTER_BY_CATEGORY[category ?? ''] ?? null;

/** Filter id → the key of its chip label, resolved at render time. */
export const filterLabelKey = (key: string): LocaleKey => {
  switch (key) {
    case 'prayer':
      return LocaleKeys.parentNotifications.filterPrayers;
    case 'hifz':
      return LocaleKeys.parentNotifications.filterHifz;
    case 'study':
      return LocaleKeys.parentNotifications.filterStudy;
    case 'location':
      return LocaleKeys.parentNotifications.filterLocation;
    default:
      return LocaleKeys.parentNotifications.filterAll;
  }
};

const EMOJI_BY_CATEGORY: Record<string, string> = {
  prayer: '📿',
  prayers: '📿',
  hifz: '📖',
  memorization: '📖',
  study: '📚',
  task: '🎯',
  tasks: '🎯',
  location: '📍',
  geofence: '📍',
  wallet: '💰',
  reward: '🏆',
  rewards: '🏆',
};

export const emojiFor = (category: string | null): string =>
  EMOJI_BY_CATEGORY[category ?? ''] ?? '🔔';

const COLOR_BY_CATEGORY: Record<string, string> = {
  prayer: '#0D9488',
  prayers: '#0D9488',
  hifz: '#8B5CF6',
  memorization: '#8B5CF6',
  study: '#F59E0B',
  task: '#3B82F6',
  tasks: '#3B82F6',
  location: '#F59E0B',
  geofence: '#F59E0B',
  wallet: '#1E9E6B',
  reward: '#EC4899',
  rewards: '#EC4899',
};

export const colorFor = (category: string | null): string =>
  COLOR_BY_CATEGORY[category ?? ''] ?? '#2E7DD1';
