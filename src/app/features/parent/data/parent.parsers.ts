import { FeedRow } from '../../shared/notifications/notification.models';
import {
  Coordinate,
  Crossing,
  Dashboard,
  Insight,
  LocationRequest,
  ParentChild,
  Place,
  PrayerRow,
  TaskRow,
} from './parent.models';

/**
 * The `api/v1` payloads are read exactly like the Dart models do, with the
 * shared loose-JSON helpers from `core/network/json`. Progress reads — hifz,
 * reports, devices, achievements and members — live in
 * `parent-progress.parsers.ts` next to this file.
 */
import {
  Json,
  asList,
  asRecord,
  boolish,
  isRecord,
  listAt,
  num,
  opt,
  optNum,
  pick,
  ratio,
  root,
  str,
} from '../../../core/network/json';

/** `role` labels a family row; a row without one is a child. */
const isChildRow = (row: Json): boolean =>
  str(pick(row, ['role', 'type']), 'child').toLowerCase() === 'child';

/**
 * `GET /children` buries the list under `children`/`members`, sometimes one
 * `data` level deeper — the same walk `children_remote.dart` does. The shallow
 * `listAt` missed the wrapped answer, so a created child looked like it
 * vanished until a deeper read.
 */
const childRows = (payload: unknown, depth = 3): Json[] => {
  if (Array.isArray(payload)) return payload.filter(isRecord);
  if (!isRecord(payload) || depth <= 0) return [];
  for (const key of ['children', 'members', 'items', 'results', 'data']) {
    const value = payload[key];
    if (Array.isArray(value)) return value.filter(isRecord);
  }
  for (const value of Object.values(payload)) {
    const rows = childRows(value, depth - 1);
    if (rows.length > 0) return rows;
  }
  return [];
};

/** Flutter's repository drops a row with no id or name instead of drawing it. */
const isNamedChild = (row: Json): boolean =>
  isChildRow(row) &&
  str(pick(row, ['id', 'child_id', 'uuid']), '') !== '' &&
  str(pick(row, ['name', 'child_name']), '') !== '';

const toChild = (row: Json): ParentChild => ({
  id: str(pick(row, ['id', 'child_id', 'uuid']), ''),
  name: str(pick(row, ['name', 'child_name']), '—'),
  avatarEmoji: str(row['avatar_emoji'], '🧒'),
  stage: str(pick(row, ['stage', 'grade', 'level']), ''),
  isOnline: boolish(pick(row, ['is_online', 'online'])),
  lastSeenAt: str(pick(row, ['last_seen_at', 'last_seen']), ''),
  streakDays: num(pick(row, ['current_streak', 'streak', 'streak_days'])),
  pointsBalance: num(pick(row, ['points_balance', 'points'])),
  completion: ratio(asRecord(row['today'])['completion_percent']),
  todayPoints: num(row['today_points']),
  inviteCode: inviteCodeOf(row),
  age: opt(pick(row, ['age', 'age_label'])),
  birthDate: opt(pick(row, ['birth_date', 'birthDate'])),
  gender: opt(row['gender']),
});

export function parseChildren(payload: unknown): ParentChild[] {
  return childRows(payload).filter(isNamedChild).map(toChild);
}

/** `GET /children` sends the code flat; the create answer wraps it in `invite_code`. */
const inviteCodeOf = (row: Json): string | null => {
  const raw = row['invite_code'];
  if (typeof raw === 'string') return raw === '' ? null : raw;
  return opt(pick(asRecord(raw), ['code', 'invite_code']));
};

/**
 * `ChildSummary.fromJson` over the single record `GET /children/{id}` answers
 * with. That call carries no presence fields, so the counts parse to 0 and the
 * tile shows only what this record actually sent.
 */
export function parseChildDetails(payload: unknown): ParentChild | null {
  const row = root(payload);
  return Object.keys(row).length === 0 ? null : toChild(row);
}

export function parseDashboard(payload: unknown): Dashboard {
  const holder = root(payload);
  return {
    score: Math.round(
      ratio(pick(holder, ['score', 'family_score', 'completion_percent']), 0) * 100,
    ),
    delta: str(pick(holder, ['delta', 'change', 'trend_label']), ''),
    pulse: Array.isArray(holder['pulse'])
      ? (holder['pulse'] as unknown[]).map((v) => ratio(v))
      : [],
    prediction: holder['prediction'] ? str(holder['prediction']) : null,
  };
}

export function parseInsights(payload: unknown): Insight[] {
  return listAt(payload).map((row) => ({
    id: str(row['id'], ''),
    title: str(pick(row, ['title', 'heading']), ''),
    description: str(pick(row, ['description', 'message', 'body']), ''),
    actionLabel: pick(row, ['action_label', 'cta', 'action'])
      ? str(pick(row, ['action_label', 'cta', 'action']))
      : null,
  }));
}

export function parseNotifications(payload: unknown): FeedRow[] {
  return listAt(payload).map((row) => ({
    id: str(row['id'], ''),
    title: str(pick(row, ['title', 'heading', 'message']), ''),
    body: str(pick(row, ['body', 'description', 'text']), ''),
    createdAt: str(pick(row, ['created_at', 'time', 'at']), ''),
    isRead: boolish(pick(row, ['is_read', 'read'])),
    category: str(pick(row, ['category', 'type']), 'general'),
  }));
}

/** Prayers live at `prayers`, `data.prayers` or `checklist.prayers`. */
export function parseChecklist(payload: unknown): { prayers: PrayerRow[]; tasks: TaskRow[] } {
  const holder = root(payload);
  const nested = asRecord(holder['checklist']);
  const prayers = (
    asList(holder['prayers']).length ? asList(holder['prayers']) : asList(nested['prayers'])
  ).map<PrayerRow>((row) => ({
    key: str(pick(row, ['prayer', 'key', 'name']), ''),
    label: str(pick(row, ['label', 'label_ar']), ''),
    emoji: str(row['emoji'], '🕌'),
    done: isDoneRow(row),
  }));
  const tasks = (
    asList(holder['tasks']).length ? asList(holder['tasks']) : asList(nested['tasks'])
  ).map(parseTask);
  return { prayers, tasks };
}

/** `true` for any truthy backend done shape, including the `status` field. */
function isDoneRow(row: Json): boolean {
  if (boolish(pick(row, ['done', 'is_done', 'completed', 'is_completed']))) return true;
  const state = str(pick(row, ['status', 'state'])).toLowerCase();
  return state === 'done' || state === 'completed';
}

export const parseTask = (row: Json): TaskRow => ({
  // The checklist embeds today's instances (`task_id`, `status`) while
  // `GET /tasks` returns the assignment itself (`id`); deleting by the
  // task id is what the row must carry, so the instance rows fall back to it.
  id: str(pick(row, ['id', 'task_id']), ''),
  title: str(pick(row, ['title', 'name']), ''),
  details: str(pick(row, ['details', 'description']), ''),
  iconEmoji: str(row['icon_emoji'], '✅'),
  points: num(pick(row, ['points_reward', 'points', 'reward']), 5),
  done: isDoneRow(row),
  dueTime: str(row['due_time'], ''),
  recurrence: str(row['recurrence'], 'daily'),
});

export const parsePlaces = (payload: unknown): Place[] =>
  listAt(payload).map((row) => ({
    id: str(row['id'], ''),
    name: str(pick(row, ['name', 'title']), ''),
    label: str(pick(row, ['label', 'type', 'kind']), 'other'),
    lat: optNum(pick(row, ['lat', 'latitude'])),
    lng: optNum(pick(row, ['lng', 'lon', 'longitude'])),
    radius: optNum(pick(row, ['radius', 'radius_m', 'radius_meters'])),
  }));

export const parseCoordinates = (payload: unknown): Coordinate[] =>
  listAt(payload).map((row) => {
    const inner = nestedOwner(row);
    return {
      childId: str(pick(inner, ['child_id', 'id']), ''),
      name: str(pick(inner, ['name', 'full_name']), ''),
      lat: optNum(pick(inner, ['latitude', 'lat'])),
      lng: optNum(pick(inner, ['longitude', 'lng'])),
      address: pick(inner, ['address', 'address_label'])
        ? str(pick(inner, ['address', 'address_label']))
        : null,
      at: inner['last_seen_at'] ? str(inner['last_seen_at']) : null,
      isOnline: boolish(pick(inner, ['is_online', 'online'])),
    };
  });

/**
 * `GET /children/{id}/location` answers `{ last_known: { lat, lng, address,
 * recorded_at, age_minutes } | null }`. Returns `null` when the child has never shared.
 */
export function parseChildLastKnownLocation(
  payload: unknown,
  childId: string,
  childName = '',
  isOnline = false,
): Coordinate | null {
  const holder = root(payload);
  const raw = holder['last_known'];
  if (raw === null || raw === undefined || !isRecord(raw)) return null;
  const lat = optNum(pick(raw, ['lat', 'latitude']));
  const lng = optNum(pick(raw, ['lng', 'longitude']));
  if (lat === null || lng === null) return null;
  return {
    childId,
    name: childName,
    lat,
    lng,
    address: opt(pick(raw, ['address', 'address_label'])),
    at: opt(pick(raw, ['recorded_at', 'last_seen_at', 'updated_at'])),
    isOnline,
  };
}

/** `FamilyCoordinate.fromJson` looks one level into child/member/user/data. */
const nestedOwner = (row: Json): Json => {
  for (const key of ['child', 'member', 'user', 'data']) {
    if (isRecord(row[key])) return row[key] as Json;
  }
  return row;
};

export const parseCrossings = (payload: unknown): Crossing[] =>
  listAt(payload).map((row) => {
    const type = str(pick(row, ['type', 'event']), '').toLowerCase();
    return {
      placeName: str(pick(row, ['place_name', 'place']), ''),
      type: type === 'entry' || type === 'enter' || type === 'in' ? 'entry' : 'exit',
      time: pick(row, ['occurred_at', 'logged_at', 'created_at', 'at'])
        ? str(pick(row, ['occurred_at', 'logged_at', 'created_at', 'at']))
        : null,
    };
  });

export function parseLocationRequest(payload: unknown): LocationRequest {
  let holder = root(payload);
  for (const key of ['request', 'location_request']) {
    if (isRecord(holder[key])) holder = holder[key] as Json;
  }
  const location = asRecord(holder['location']);
  const status = str(holder['status'], 'pending');
  return {
    id: str(pick(holder, ['id', 'request_id']), ''),
    status,
    isPending: ['pending', 'waiting', 'sent', 'requested', 'new'].includes(status),
    lat: optNum(pick(holder, ['lat', 'latitude']) ?? location['lat']),
    lng: optNum(pick(holder, ['lng', 'longitude']) ?? location['lng']),
    requestedAt: pick(holder, ['requested_at', 'created_at'])
      ? str(pick(holder, ['requested_at', 'created_at']))
      : null,
  };
}
