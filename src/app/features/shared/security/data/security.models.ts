import {
  Json,
  asList,
  boolish,
  isRecord,
  listAt,
  num,
  opt,
  pick,
  root,
  str,
} from '../../../../core/network/json';

/**
 * `privacy_preferences.dart` plus the `me/devices` and `me/security` readers. The
 * keys are the server's snake_case names, so a toggle the web flips writes the
 * same field the Flutter client does.
 */
export const PrivacyKeys = {
  biometric: 'biometric_enabled',
  autoLock: 'auto_lock_enabled',
  hideContent: 'hide_notification_content',
  autoLocation: 'auto_location_requests',
} as const;

export type PrivacyField = keyof typeof PrivacyKeys;

export interface PrivacyFlags {
  readonly biometric: boolean;
  readonly autoLock: boolean;
  readonly hideContent: boolean;
  readonly autoLocation: boolean;
}

/** `PrivacyPreferences` defaults: what a device runs before the server answers. */
export const DEFAULT_FLAGS: PrivacyFlags = {
  biometric: true,
  autoLock: true,
  hideContent: true,
  autoLocation: false,
};

export interface MyDevice {
  readonly id: string;
  readonly name: string;
  readonly platform: string;
  readonly lastSeen: string | null;
  /** Only what the server actually answers; a device with no IP shows no IP line. */
  readonly ip: string | null;
  readonly current: boolean;
}

export interface SecurityEvent {
  readonly id: string;
  readonly event: string;
  readonly at: string | null;
}

/**
 * `PrivacyPreferences.readFlag`: absent or unusable answers `null`, so a partial
 * server reply never resets a switch the device is already honouring.
 */
export function flagAt(payload: unknown, key: string): boolean | null {
  const holder = root(payload);
  const nested = isRecord(holder['settings']) ? holder['settings'] : undefined;
  const value = pick(holder, [key]) ?? (nested ? pick(nested, [key]) : undefined);
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') {
    const text = value.toLowerCase().trim();
    if (['true', '1', 'yes'].includes(text)) return true;
    if (['false', '0', 'no'].includes(text)) return false;
    return null;
  }
  return boolish(value) || (typeof value === 'number' && value !== 0);
}

/** Only the flags the server actually named — the rest keep their local value. */
export function flagsFrom(payload: unknown): Partial<PrivacyFlags> {
  const named: [PrivacyField, boolean][] = [];
  for (const [field, key] of Object.entries(PrivacyKeys) as [PrivacyField, string][]) {
    const value = flagAt(payload, key);
    if (value !== null) named.push([field, value]);
  }
  return Object.fromEntries(named) as Partial<PrivacyFlags>;
}

/** `myDevices`: rows under `devices`, or the bare list the envelope carries. */
export function parseDevices(payload: unknown): MyDevice[] {
  const holder = root(payload);
  const rows = asList(holder['devices']);
  return (rows.length > 0 ? rows : listAt(holder)).map(deviceRow);
}

const deviceRow = (row: Json): MyDevice => ({
  id: str(pick(row, ['id', 'device_id']), ''),
  name: str(pick(row, ['name', 'device_name', 'label']), '—'),
  platform: str(pick(row, ['platform', 'os']), '').toLowerCase(),
  lastSeen: opt(pick(row, ['last_seen', 'last_seen_at', 'last_active_at'])),
  ip: opt(pick(row, ['ip', 'ip_address'])),
  current: boolish(pick(row, ['is_current', 'current'])),
});

/** `securityLog`: rows under `logs`, `events`, or whatever envelope is used. */
export function parseSecurityLog(payload: unknown): SecurityEvent[] {
  const holder = root(payload);
  for (const key of ['logs', 'events']) {
    const rows = asList(holder[key]);
    if (rows.length > 0) return rows.map(eventRow);
  }
  return listAt(holder).map(eventRow);
}

const eventRow = (row: Json): SecurityEvent => ({
  id: str(pick(row, ['id', 'event_id']), ''),
  event: str(pick(row, ['event', 'action', 'type']), ''),
  at: opt(pick(row, ['at', 'created_at', 'occurred_at'])),
});

/** `SecurityHeroCard`: how many of the four protections are on, and the level. */
export const protectedCount = (flags: PrivacyFlags): number =>
  Object.values(flags).filter(Boolean).length;

export const protectionLevel = (count: number): 'high' | 'medium' | 'low' =>
  count >= 4 ? 'high' : count >= 2 ? 'medium' : 'low';

/** The newest successful login in the log, as an epoch — `LastLoginTile` reads this. */
export function lastLoginAt(events: readonly SecurityEvent[]): number | null {
  const stamps = events
    .filter((event) => /login|sign[_-]?in/i.test(event.event))
    .map((event) => (event.at ? num(Date.parse(event.at), NaN) : NaN))
    .filter((stamp) => Number.isFinite(stamp));
  return stamps.length > 0 ? Math.max(...stamps) : null;
}
