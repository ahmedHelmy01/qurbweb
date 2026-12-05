import {
  Json,
  asRecord,
  boolish,
  listAt,
  mergeWrapper,
  opt,
  optNum,
  pick,
  rowDone,
  rowsOf,
  str,
} from '../../../core/network/json';
import {
  ChildChecklist,
  ChildLocationRequest,
  ChildNotification,
  ChildPlace,
  ChildPrayer,
  ChildProfile,
  ChildSummary,
  ChildTask,
} from './child.models';

/** The status values that still await the child (`ChildLocationRequest.isPending`). */
const PENDING = ['', 'pending', 'sent', 'requested', 'new'];

/** The wrapper the endpoint hides the object in, mirroring the Dart models. */
const through = (payload: unknown, keys: string[]): Json => {
  const map = asRecord(payload);
  for (const key of keys) {
    if (map[key] && typeof map[key] === 'object' && !Array.isArray(map[key]))
      return map[key] as Json;
  }
  return map;
};

export function parsePrayers(payload: unknown): ChildPrayer[] {
  return rowsOf(payload, 'prayers')
    .map((row) => ({
      key: str(pick(row, ['prayer', 'key', 'name'])),
      label: str(pick(row, ['label', 'title', 'name', 'prayer'])),
      emoji: str(pick(row, ['emoji', 'icon_emoji']), '🕌'),
      done: rowDone(row),
    }))
    .filter((prayer) => prayer.key !== '');
}

export function parseTasks(payload: unknown): ChildTask[] {
  const rows = [
    ...rowsOf(payload, 'tasks'),
    ...rowsOf(payload, 'task_instances'),
    ...rowsOf(payload, 'today_tasks'),
  ];
  return rows
    .map((row) => ({
      id: str(pick(row, ['instance_id', 'task_instance_id', 'id'])),
      title: str(pick(row, ['title', 'name'])),
      emoji: opt(pick(row, ['icon_emoji', 'emoji', 'icon'])),
      isDone: rowDone(row),
      points: optNum(pick(row, ['points_reward', 'points'])),
      dueTime: opt(pick(row, ['due_time', 'due_at'])),
      status: opt(pick(row, ['status', 'state'])),
    }))
    .filter((task) => task.id !== '' && task.title !== '');
}

/**
 * `ChildChecklistSummary`: the hero reads the server's counters, and only
 * derives progress from the rows when the payload carries no percentage.
 */
export function parseSummary(payload: unknown): ChildSummary | null {
  const holder = mergeWrapper(payload);
  const raw = holder['summary'];
  if (raw === null || raw === undefined || typeof raw !== 'object' || Array.isArray(raw))
    return null;
  const row = asRecord(raw);
  const summary = {
    prayersDone: optNum(row['prayers_done']),
    prayersTotal: optNum(row['prayers_total']),
    tasksDone: optNum(row['tasks_done']),
    tasksTotal: optNum(row['tasks_total']),
    pointsEarned: optNum(row['points_earned']),
    pointsBalance: optNum(row['points_balance']),
    currentStreak: optNum(row['current_streak']),
    longestStreak: optNum(row['longest_streak']),
    tier: opt(pick(row, ['tier', 'level'])),
    isActiveDay: row['is_active_day'] === true,
  };
  const percent = optNum(row['completion_percent']);
  const done = (summary.prayersDone ?? 0) + (summary.tasksDone ?? 0);
  const total = (summary.prayersTotal ?? 0) + (summary.tasksTotal ?? 0);
  return {
    ...summary,
    progress:
      percent !== null ? Math.min(1, Math.max(0, percent / 100)) : total > 0 ? done / total : null,
    hasNumbers:
      summary.prayersDone !== null ||
      summary.prayersTotal !== null ||
      percent !== null ||
      summary.currentStreak !== null,
  };
}

export function parseChecklist(payload: unknown): ChildChecklist {
  return {
    prayers: parsePrayers(payload),
    tasks: parseTasks(payload),
    summary: parseSummary(payload),
  };
}

/** "11 سنة" is a locale string, so the parser hands the number to the screen. */
export function parseProfile(payload: unknown): ChildProfile {
  const row = through(payload, ['profile', 'data', 'child']);
  const birth = opt(pick(row, ['birth_date', 'dob']));
  return {
    name: str(row['name']),
    age: opt(pick(row, ['age', 'age_label'])),
    years: birth === null ? null : ageFrom(birth),
    avatar: opt(pick(row, ['avatar', 'avatar_emoji', 'image'])),
    stage: opt(pick(row, ['stage', 'grade'])),
    pointsBalance: optNum(pick(row, ['points_balance', 'points'])),
    currentStreak: optNum(pick(row, ['current_streak', 'streak'])),
    longestStreak: optNum(pick(row, ['longest_streak', 'best_streak'])),
    tier: opt(pick(row, ['tier', 'level'])),
  };
}

export function parsePlaces(payload: unknown): ChildPlace[] {
  return listAt(payload).map((row) => ({
    id: str(pick(row, ['id', 'place_id'])),
    label: str(pick(row, ['label', 'name', 'title'])),
    emoji: opt(pick(row, ['icon_emoji', 'emoji', 'icon'])),
    lat: optNum(pick(row, ['latitude', 'lat'])),
    lng: optNum(pick(row, ['longitude', 'lng', 'long'])),
    radius: optNum(pick(row, ['radius', 'radius_meters'])),
    isHome: str(pick(row, ['type', 'kind'])).toLowerCase() === 'home' || boolish(row['is_home']),
  }));
}

/** Only the requests still needing an answer reach the card list. */
export function parseLocationRequests(payload: unknown): ChildLocationRequest[] {
  return listAt(payload)
    .map((raw) => {
      const row = through(raw, ['location_request', 'request', 'data']);
      const status = opt(pick(row, ['status', 'state']));
      const expiresAt = opt(pick(row, ['expires_at', 'expire_at']));
      return {
        id: str(pick(row, ['id', 'request_id'])),
        status,
        createdAt: opt(pick(row, ['created_at', 'requested_at'])),
        expiresAt,
        parentName: opt(pick(row, ['parent_name', 'requested_by_name', 'requested_by'])),
        needsAnswer:
          PENDING.includes((status ?? '').toLowerCase().trim()) &&
          (expiresAt === null || new Date(expiresAt).getTime() >= Date.now()),
      };
    })
    .filter((request) => request.id !== '' && request.needsAnswer);
}

/** The backend marks read with a `read_at` timestamp, not a boolean. */
export function parseChildNotifications(payload: unknown): ChildNotification[] {
  return listAt(payload).map((row) => {
    const flag = pick(row, ['is_read', 'read']);
    return {
      id: str(row['id']),
      title: str(row['title']),
      body: str(pick(row, ['body', 'message', 'description'])),
      category: opt(pick(row, ['category', 'type'])),
      createdAt: opt(pick(row, ['created_at', 'at', 'time'])),
      isRead:
        pick(row, ['read_at', 'readAt', 'read_at_at']) !== undefined ||
        flag === true ||
        flag === 1 ||
        String(flag ?? '').toLowerCase() === 'true',
    };
  });
}

const ageFrom = (iso: string): number | null => {
  const birth = new Date(iso);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  const hadBirthday =
    now.getMonth() > birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() >= birth.getDate());
  const years = now.getFullYear() - birth.getFullYear() - (hadBirthday ? 0 : 1);
  return years < 0 ? null : years;
};
