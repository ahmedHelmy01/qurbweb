import {
  Json,
  asRecord,
  listAt,
  mergeWrapper,
  opt,
  optNum,
  pick,
  rowsOf,
  str,
} from '../../../core/network/json';
import { AchievementBadge, AchievementsSummary, ChildReward } from './child.models';

/**
 * The reward and badge reads, field-for-field the way `child_models.dart`
 * reads them: several aliases per value, and nothing invented when the server
 * stayed quiet. The dream reads live in `shared/dream/dream.parsers.ts` — the
 * parent reads the same card through `GET children/{id}/dream`.
 */

/** The first map under these keys wins; otherwise the unwrapped payload is the map. */
function scalars(payload: unknown): Json {
  const map = mergeWrapper(payload);
  for (const key of ['summary', 'stats', 'progress', 'meta']) {
    const inner = map[key];
    if (inner && typeof inner === 'object' && !Array.isArray(inner)) return inner as Json;
  }
  return map;
}

/** `unlocked_at` / `achieved_at` / a bare boolean or count all mean the same thing. */
const unlockedBy = (row: Json): boolean => {
  const flag = pick(row, ['unlocked_at', 'achieved_at', 'unlocked']);
  if (flag === true) return true;
  if (typeof flag === 'number') return flag > 0;
  return typeof flag === 'string' && flag.trim() !== '';
};

export function parseRewards(payload: unknown): ChildReward[] {
  const rows = listAt(payload).length > 0 ? listAt(payload) : rowsOf(payload, 'rewards');
  return rows
    .map((raw) => {
      const row = asRecord(raw);
      const wait = asRecord(row['reward_request'] ?? row['request']);
      const status = opt(pick(row, ['status', 'request_status'])) ?? opt(wait['status']);
      return {
        id: str(pick(row, ['id', 'reward_id'])),
        title: str(pick(row, ['title', 'name'])),
        emoji: opt(pick(row, ['icon_emoji', 'emoji', 'icon'])),
        status,
        isRequested:
          status === 'pending' || row['is_requested'] === true || Object.keys(wait).length > 0,
        requestId: opt(wait['id']) ?? opt(row['request_id']),
        points: optNum(pick(row, ['points', 'points_cost', 'cost', 'cost_points'])),
      };
    })
    .filter((reward) => reward.id !== '' && reward.title !== '');
}

/** One badge, with the server's own criteria so the bar is never invented. */
export function parseReward(payload: unknown): ChildReward | null {
  const rows = parseRewards({ data: [rewardRow(payload)] });
  return rows[0] ?? null;
}

/** The answer to a request is the reward, sometimes wrapped in `{reward: …}`. */
function rewardRow(payload: unknown): Json {
  const map = mergeWrapper(payload);
  const inner = map['reward'];
  return inner && typeof inner === 'object' && !Array.isArray(inner) ? (inner as Json) : map;
}

export function parseBadges(payload: unknown): AchievementBadge[] {
  const underAchievements = rowsOf(payload, 'achievements');
  const rows = underAchievements.length > 0 ? underAchievements : listAt(payload);
  return rows.map((raw) => {
    const row = asRecord(raw);
    const have = optNum(pick(row, ['progress_value', 'progress']));
    const need = optNum(row['criteria_value']);
    return {
      id: str(pick(row, ['id', 'achievement_id'])),
      title: str(pick(row, ['title', 'name'])),
      subtitle: opt(pick(row, ['subtitle', 'description', 'desc'])),
      emoji: opt(pick(row, ['icon_emoji', 'emoji', 'icon'])),
      unlocked: unlockedBy(row),
      points: optNum(pick(row, ['points', 'points_earned', 'reward'])),
      tier: opt(pick(row, ['tier', 'level'])),
      criteriaType: opt(pick(row, ['criteria_type', 'criteria'])),
      achievedAt: opt(pick(row, ['unlocked_at', 'achieved_at'])),
      have,
      need,
      progress: have === null || need === null || need <= 0 ? null : Math.min(1, have / need),
    };
  });
}

/** One request serves the scalars and the grid, the way the Dart screen reads it. */
export function parseAchievements(payload: unknown): AchievementsSummary {
  const row = scalars(payload);
  const badges = parseBadges(payload);
  // An `active_days` badge reports the child's real day count as its progress value.
  const dayCounts = badges
    .filter((badge) => badge.criteriaType === 'active_days' && badge.have !== null)
    .map((badge) => badge.have ?? 0);
  return {
    currentStreak: optNum(pick(row, ['current_streak', 'streak', 'consecutive_days'])),
    longestStreak: optNum(pick(row, ['longest_streak', 'best_streak', 'max_streak'])),
    points: optNum(pick(row, ['points', 'points_balance', 'balance'])),
    level: optNum(pick(row, ['level', 'tier_level'])),
    badges,
    activeDays: dayCounts.length === 0 ? null : Math.max(...dayCounts),
  };
}
