import { FeedRow } from '../../shared/notifications/notification.models';

/**
 * The child's own reads — `child_models.dart` + `child_home_models.dart`. The
 * child never sends a `child_id`: the bearer token plus `X-Device-Uid` is what
 * tells the server who is asking, so every shape here is "my data".
 */

/**
 * One prayer chip. Field names match the parent's `PrayerRow` on purpose, so
 * `QPrayerStrip` renders the checklist of either flavor.
 */
export interface ChildPrayer {
  readonly key: string;
  readonly label: string;
  readonly emoji: string;
  readonly done: boolean;
}

export interface ChildTask {
  readonly id: string;
  readonly title: string;
  readonly emoji: string | null;
  readonly isDone: boolean;
  readonly points: number | null;
  readonly dueTime: string | null;
  readonly status: string | null;
}

/**
 * The `summary` block the server ships with the checklist. These are the numbers
 * the hero must show — counting the rows locally can disagree with the backend.
 */
export interface ChildSummary {
  readonly prayersDone: number | null;
  readonly prayersTotal: number | null;
  readonly tasksDone: number | null;
  readonly tasksTotal: number | null;
  readonly pointsEarned: number | null;
  readonly pointsBalance: number | null;
  readonly currentStreak: number | null;
  readonly longestStreak: number | null;
  readonly tier: string | null;
  readonly isActiveDay: boolean;
  /** 0–1, preferring the server's own percentage; null when it sent no numbers. */
  readonly progress: number | null;
  readonly hasNumbers: boolean;
}

export interface ChildChecklist {
  readonly prayers: readonly ChildPrayer[];
  readonly tasks: readonly ChildTask[];
  readonly summary: ChildSummary | null;
}

export interface ChildProfile {
  readonly name: string;
  /** The server's own label, else null — the screen formats `years` instead. */
  readonly age: string | null;
  readonly years: number | null;
  readonly avatar: string | null;
  readonly stage: string | null;
  readonly pointsBalance: number | null;
  readonly currentStreak: number | null;
  readonly longestStreak: number | null;
  readonly tier: string | null;
}

/** A place the family registered, as the child's geofence list describes it. */
export interface ChildPlace {
  readonly id: string;
  readonly label: string;
  readonly emoji: string | null;
  readonly lat: number | null;
  readonly lng: number | null;
  readonly radius: number | null;
  readonly isHome: boolean;
}

/** A parent asking where the child is; only `needsAnswer` rows get a card. */
export interface ChildLocationRequest {
  readonly id: string;
  readonly status: string | null;
  readonly createdAt: string | null;
  readonly expiresAt: string | null;
  readonly parentName: string | null;
  readonly needsAnswer: boolean;
}

/** The child's feed answers with the same row the family feed uses. */
export type ChildNotification = FeedRow;

/** Hifz counts pages, study and sport count minutes — one row shape, three ledgers. */
export type ProgressUnit = 'pages' | 'min';

/** One memorization / study / sport session as the server stored it. */
export interface ProgressRow {
  readonly id: string;
  readonly title: string;
  readonly emoji: string;
  readonly amount: number;
  readonly unit: ProgressUnit;
  readonly kind: 'new' | 'review';
  readonly createdAt: string | null;
}

/** Totals the same response carries; `null` means the server did not answer them. */
export interface ProgressTotals {
  readonly today: number | null;
  readonly week: number | null;
  readonly month: number | null;
  readonly streak: number | null;
  readonly unit: ProgressUnit;
}

/** A subject or sport type the child picks from before logging. */
export interface ProgressOption {
  readonly id: string;
  readonly name: string;
  readonly emoji: string | null;
}

/**
 * A reward the parent set, from `GET /child/rewards`. `requestId` is the waiting
 * request the child can cancel; `points` is what the server charges for it.
 */
export interface ChildReward {
  readonly id: string;
  readonly title: string;
  readonly emoji: string | null;
  readonly status: string | null;
  readonly isRequested: boolean;
  readonly requestId: string | null;
  readonly points: number | null;
}

/** One badge, with the server's own criteria so the bar is never invented. */
export interface AchievementBadge {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly emoji: string | null;
  readonly unlocked: boolean;
  readonly points: number | null;
  readonly tier: string | null;
  readonly criteriaType: string | null;
  readonly achievedAt: string | null;
  /** The server's own two numbers, kept so the line can print them verbatim. */
  readonly have: number | null;
  readonly need: number | null;
  /** 0–1 from `progress_value / criteria_value`; null when the server sent neither. */
  readonly progress: number | null;
}

/** The scalars above the badge grid — every one of them optional. */
export interface AchievementsSummary {
  readonly currentStreak: number | null;
  readonly longestStreak: number | null;
  readonly points: number | null;
  readonly level: number | null;
  readonly badges: readonly AchievementBadge[];
  /** The highest `active_days` progress the server reported, else null. */
  readonly activeDays: number | null;
}
