import { LocaleKey } from '../../../core/i18n/locale-keys';

/**
 * View models for the parent tabs. The names follow the Dart classes
 * (`ChildSummary`, `HomeDashboard`, `PlaceItem`, …) and every field is filled
 * from the server's snake_case payload — no field is invented client-side.
 */

export interface ParentChild {
  readonly id: string;
  readonly name: string;
  readonly avatarEmoji: string;
  readonly stage: string;
  readonly isOnline: boolean;
  readonly lastSeenAt: string;
  readonly streakDays: number;
  readonly pointsBalance: number;
  /** Today's completion, 0..1, already computed by the server. */
  readonly completion: number;
  readonly todayPoints: number;
  readonly inviteCode: string | null;
  /** `ChildSummary` reads `age`/`age_label` and `birth_date` — the tile needs both. */
  readonly age: string | null;
  readonly birthDate: string | null;
  readonly gender: string | null;
}

/**
 * `childrenActionsProvider.addChild`: the record the server created plus the
 * invite code it handed over in the same answer. That code is shown once — a
 * later `GET …/invite-code` can come back 403.
 */
export interface CreatedChild {
  readonly child: ParentChild | null;
  readonly inviteCode: string | null;
}

export interface Dashboard {
  readonly score: number;
  readonly delta: string;
  readonly pulse: readonly number[];
  readonly prediction: string | null;
}

export interface Insight {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly actionLabel: string | null;
}

export interface PrayerRow {
  readonly key: string;
  readonly label: string;
  readonly emoji: string;
  readonly done: boolean;
}

export interface TaskRow {
  readonly id: string;
  readonly title: string;
  readonly details: string;
  readonly iconEmoji: string;
  readonly points: number;
  readonly done: boolean;
  readonly dueTime: string;
  readonly recurrence: string;
}

export interface Checklist {
  readonly prayers: readonly PrayerRow[];
  readonly tasks: readonly TaskRow[];
}

export interface Place {
  readonly id: string;
  readonly name: string;
  readonly label: string;
  readonly lat: number | null;
  readonly lng: number | null;
  readonly radius: number | null;
}

export interface Coordinate {
  readonly childId: string;
  readonly name: string;
  readonly lat: number | null;
  readonly lng: number | null;
  readonly address: string | null;
  readonly at: string | null;
  readonly isOnline: boolean;
}

export interface Crossing {
  readonly placeName: string;
  readonly type: 'entry' | 'exit';
  readonly time: string | null;
}

export interface LocationRequest {
  readonly id: string;
  readonly status: string;
  readonly isPending: boolean;
  readonly lat: number | null;
  readonly lng: number | null;
  readonly requestedAt: string | null;
}

export interface HifzEntry {
  readonly id: string;
  readonly surah: string;
  readonly pages: number;
  readonly kind: 'new' | 'review';
  readonly fromAyah: number | null;
  readonly toAyah: number | null;
  readonly createdAt: string | null;
}

export interface HifzHistory {
  readonly entries: readonly HifzEntry[];
  readonly todayPages: number;
  readonly weekPages: number;
  readonly monthPages: number;
  readonly streak: number;
  readonly longestStreak: number;
  readonly completionPercent: number;
  readonly pointsBalance: number;
}

/** `HifzActivity`: the gamification block `POST …/memorization` answers with. */
export interface HifzActivity {
  readonly pointsEarned: number;
  readonly pointsBalance: number;
  readonly currentStreak: number;
  readonly duplicate: boolean;
}

export interface ReportDay {
  readonly date: string;
  readonly completion: number;
  readonly prayersDone: number;
  readonly prayersTotal: number;
  readonly tasksDone: number;
  readonly tasksTotal: number;
  readonly hifzPages: number;
  readonly studyMinutes: number;
}

export interface ChildReport {
  readonly id: string;
  readonly name: string;
  readonly avatarEmoji: string;
  readonly days: readonly ReportDay[];
  readonly averages: number;
  readonly totals: Record<string, number>;
}

export interface Report {
  readonly days: readonly ReportDay[];
  readonly children: readonly ChildReport[];
}

export interface ChildDevice {
  readonly id: string;
  readonly name: string;
  readonly isActive: boolean;
  readonly lastSeen: string | null;
}

export interface Achievement {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly iconEmoji: string;
  readonly unlockedAt: string | null;
}

export interface FamilyMember {
  readonly id: string;
  readonly name: string;
  readonly role: string;
}

/** `RewardItem` — one row of the family catalogue the parent owns. */
export interface ParentReward {
  readonly id: string;
  readonly childId: string | null;
  readonly title: string;
  readonly cost: number | null;
  readonly description: string | null;
}

/** `RewardRequestItem` — a child's ask that is waiting on the parent's decision. */
export interface RewardRequest {
  readonly id: string;
  readonly rewardTitle: string;
  readonly childName: string;
  readonly iconEmoji: string | null;
  readonly pointsSpent: number | null;
  readonly status: string;
}

/** One entry of the flavor's bottom nav, resolved through i18n at render. */
export interface NavTab {
  readonly path: string;
  readonly icon: string;
  readonly label: LocaleKey;
}
