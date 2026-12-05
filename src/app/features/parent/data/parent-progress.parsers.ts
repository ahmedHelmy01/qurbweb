import {
  Achievement,
  ChildDevice,
  ChildReport,
  FamilyMember,
  HifzActivity,
  HifzEntry,
  HifzHistory,
  Report,
  ReportDay,
} from './parent.models';

/**
 * The progress half of `parent.parsers.ts`: what the child memorized, studied
 * and earned, plus the devices and the family roster. Same loose-JSON reading
 * rules as the Dart models, shared helpers from `core/network/json`.
 */
import {
  Json,
  asList,
  asRecord,
  boolish,
  isRecord,
  listAt,
  num,
  optNum,
  pick,
  ratio,
  root,
  str,
} from '../../../core/network/json';

export function parseHifzHistory(payload: unknown): HifzHistory {
  const holder = root(payload);
  const totals = asRecord(holder['totals']);
  const entries = asList(pick(holder, ['logs', 'entries', 'sessions']))
    .map<HifzEntry>((row) => ({
      id: str(pick(row, ['id', 'session_id']), ''),
      surah: str(pick(row, ['surah_name', 'surah', 'title', 'name']), ''),
      pages: num(pick(row, ['pages', 'page_count', 'amount'])),
      kind: str(pick(row, ['kind', 'type', 'entry_type']), 'new') === 'review' ? 'review' : 'new',
      fromAyah: optNum(row['from_ayah']),
      toAyah: optNum(row['to_ayah']),
      createdAt: str(pick(row, ['logged_at', 'occurred_at', 'created_at', 'at']), ''),
    }))
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  return {
    entries,
    todayPages: num(pick(totals, ['today_pages', 'pages_today']), sumPages(entries, 1)),
    weekPages: num(pick(totals, ['week_pages', 'pages_week']), sumPages(entries, 7)),
    monthPages: num(pick(totals, ['month_pages', 'pages_month']), sumPages(entries, 30)),
    streak: num(pick(totals, ['current_streak', 'streak'])),
    longestStreak: num(totals['longest_streak']),
    completionPercent: num(totals['completion_percent']),
    pointsBalance: num(totals['points_balance']),
  };
}

const sumPages = (entries: HifzEntry[], days: number): number => {
  const from = Date.now() - days * 86_400_000;
  return entries
    .filter((entry) => new Date(entry.createdAt ?? 0).getTime() >= from)
    .reduce((sum, entry) => sum + entry.pages, 0);
};

/** `HifzActivity.fromJson`: the `activity` block, or the payload itself. */
export function parseActivity(payload: unknown): HifzActivity {
  const outer = asRecord(payload);
  const holder = isRecord(outer['activity']) ? asRecord(outer['activity']) : root(payload);
  return {
    pointsEarned: num(pick(holder, ['points_earned'])),
    pointsBalance: num(pick(holder, ['points_balance'])),
    currentStreak: num(pick(holder, ['current_streak', 'streak'])),
    duplicate: boolish(holder['duplicate']),
  };
}

export function parseReport(payload: unknown): Report {
  const holder = root(payload);
  return {
    days: asList(holder['days']).map(parseDay),
    children: asList(holder['children']).map(parseChildReport),
  };
}

/** `GET reports/children/{id}`: the same child row the family report carries, unwrapped. */
export function parseOneChildReport(payload: unknown): ChildReport {
  return parseChildReport(root(payload));
}

const parseChildReport = (row: Json): ChildReport => ({
  id: str(row['id'], ''),
  name: str(row['name'], ''),
  avatarEmoji: str(row['avatar_emoji'], '🧒'),
  days: asList(pick(row, ['days', 'daily'])).map(parseDay),
  averages: ratio(asRecord(row['averages'])['completion_percent']),
  totals: Object.fromEntries(
    Object.entries(asRecord(row['totals'])).filter(([, v]) => typeof v === 'number'),
  ) as Record<string, number>,
});

const parseDay = (row: Json): ReportDay => ({
  date: str(pick(row, ['date', 'day']), ''),
  completion: ratio(pick(row, ['completion_percent', 'completion', 'percent'])),
  prayersDone: num(pick(row, ['prayers_done', 'prayers'])),
  prayersTotal: num(row['prayers_total']),
  tasksDone: num(pick(row, ['tasks_done', 'tasks'])),
  tasksTotal: num(row['tasks_total']),
  hifzPages: num(pick(row, ['hifz_pages', 'hifz'])),
  studyMinutes: num(pick(row, ['study_minutes', 'study'])),
});

export const parseDevices = (payload: unknown): ChildDevice[] =>
  listAt(payload).map((row) => ({
    id: str(pick(row, ['id', 'device_id']), ''),
    name: str(pick(row, ['name', 'device_name', 'model']), ''),
    isActive: row['is_active'] === undefined ? true : boolish(pick(row, ['is_active', 'active'])),
    lastSeen: pick(row, ['last_seen', 'last_seen_at'])
      ? str(pick(row, ['last_seen', 'last_seen_at']))
      : null,
  }));

export const parseAchievements = (payload: unknown): Achievement[] =>
  listAt(payload).map((row) => ({
    id: str(row['id'], ''),
    title: str(pick(row, ['title', 'name']), ''),
    subtitle: str(pick(row, ['description', 'subtitle', 'label']), ''),
    iconEmoji: str(pick(row, ['icon_emoji', 'emoji', 'icon']), '🏅'),
    unlockedAt: pick(row, ['unlocked_at', 'achieved_at'])
      ? str(pick(row, ['unlocked_at', 'achieved_at']))
      : null,
  }));

export const parseMembers = (payload: unknown): FamilyMember[] =>
  listAt(payload).map((row) => ({
    id: str(row['id'], ''),
    name: str(row['name'], ''),
    role: str(row['role'], 'child'),
  }));
