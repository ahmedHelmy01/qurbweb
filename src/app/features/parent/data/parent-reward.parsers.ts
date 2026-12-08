import {
  Json,
  asList,
  asRecord,
  listAt,
  opt,
  optNum,
  pick,
  str,
} from '../../../core/network/json';
import { ParentReward, RewardRequest } from './parent.models';

/**
 * The parent's reward reads, field-for-field the way `reward_models.dart` reads
 * them: the root falls through `data` and `reward`, the cost accepts four alias
 * keys, and a row with no id is dropped instead of shown.
 */

/** `RewardsRemote._listOf`: a bare list, else the first list under these keys. */
function rows(payload: unknown): Json[] {
  const envelope = listAt(payload);
  if (envelope.length > 0) return envelope;
  const map = asRecord(payload);
  const holders = [map, asRecord(map['data'])];
  for (const holder of holders) {
    for (const key of ['rewards', 'reward_requests', 'requests', 'items']) {
      const list = asList(holder[key]);
      if (list.length > 0) return list;
    }
  }
  const row = holders.find((holder) => Object.keys(holder).length > 0);
  return row ? [row] : [];
}

/** The one map a `POST /rewards` answer carries, under `data` or `reward`. */
const single = (payload: unknown): Json => {
  const map = asRecord(payload);
  for (const key of ['data', 'reward']) {
    const inner = asRecord(map[key]);
    if (Object.keys(inner).length > 0) return inner;
  }
  return map;
};

export function parseRewards(payload: unknown): ParentReward[] {
  return rows(payload)
    .map((row) => ({
      id: str(pick(row, ['id', 'reward_id'])),
      childId: childIdOf(row),
      title: str(pick(row, ['title', 'name'])),
      cost: optNum(pick(row, ['cost', 'cost_points', 'price', 'points', 'points_cost'])),
      description: opt(pick(row, ['description', 'details'])),
    }))
    .filter((reward) => reward.id !== '');
}

export function parseReward(payload: unknown): ParentReward | null {
  return parseRewards(single(payload))[0] ?? null;
}

/** `RewardItem.fromJson` reads `child.id` only when it is a map, never a scalar. */
function childIdOf(row: Json): string | null {
  const nested = asRecord(row['child'])['id'];
  return opt(pick(row, ['child_id', 'childId']) ?? nested);
}

export function parseRewardRequests(payload: unknown): RewardRequest[] {
  return rows(payload)
    .map((row) => {
      const reward = asRecord(row['reward']);
      const child = asRecord(row['child']);
      return {
        id: str(row['id']),
        rewardTitle: str(
          pick(reward, ['title', 'name']) ??
            pick(row, ['reward_title', 'rewardTitle', 'title']),
        ),
        childName: str(child['name'] ?? row['child_name'] ?? row['childName']),
        iconEmoji: opt(pick(row, ['icon_emoji', 'emoji']) ?? reward['icon_emoji']),
        pointsSpent: optNum(pick(row, ['points_spent', 'points_cost', 'cost_points'])),
        status: str(row['status'], 'pending'),
      };
    })
    .filter((request) => request.id !== '');
}
