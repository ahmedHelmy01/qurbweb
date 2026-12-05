import { Injectable, computed, signal } from '@angular/core';
import { QurbRole, QurbSession, hasSessionToken } from './qurb-session';

const KEYS = {
  token: 'qurb.token',
  refresh: 'qurb.refresh_token',
  userId: 'qurb.user_id',
  profile: 'qurb.profile',
  loggedIn: 'qurb.logged_in',
  role: 'qurb.role',
} as const;

/**
 * The device bindings live one key per role. Each Flutter app has its own
 * storage, so a parent can never send a child's uid — this browser serves both
 * flavors from one origin, so the role is part of the key and the header
 * follows the active session instead of whatever was linked last.
 */
const DEVICE_KEY_PREFIX = 'qurb.device_uid';
const ROLES: readonly QurbRole[] = ['parent', 'child'];

interface StoredProfile {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  avatarEmoji?: string | null;
  timezone?: string | null;
}

/**
 * Browser mirror of `lib/core/services/session_manager.dart`: every important
 * profile field is persisted once at login so screens still work offline, and
 * logout wipes the auth slice (never the device uid of a different account).
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly storage = injectStorage();

  readonly session = signal<QurbSession | null>(this.readSession());

  readonly isAuthenticated = computed(() => hasSessionToken(this.session()));

  readonly role = computed<QurbRole | null>(() => this.session()?.role ?? null);

  save(session: QurbSession): void {
    this.storage.setItem(KEYS.token, session.token);
    if (session.refreshToken) this.storage.setItem(KEYS.refresh, session.refreshToken);
    this.storage.setItem(KEYS.userId, session.userId);
    this.storage.setItem(KEYS.role, session.role);
    this.storage.setItem(
      KEYS.profile,
      JSON.stringify({
        name: session.name,
        email: session.email,
        phone: session.phone,
        avatarEmoji: session.avatarEmoji,
        timezone: session.timezone,
      } satisfies StoredProfile),
    );
    this.storage.setItem(KEYS.loggedIn, '1');
    this.session.set(session);
  }

  /** Refreshes the cached identity after `GET /me` without touching the token. */
  saveProfile(profile: StoredProfile): void {
    const current = this.session();
    if (!current) return;
    this.storage.setItem(KEYS.profile, JSON.stringify(profile));
    this.session.set({ ...current, ...profile });
  }

  accessToken(): string | null {
    return this.session()?.token ?? null;
  }

  userId(): string | null {
    return this.session()?.userId ?? null;
  }

  /** Stable per-browser id sent as `X-Device-Uid` on that role's requests. */
  ensureDeviceId(role: QurbRole): string {
    const key = `${DEVICE_KEY_PREFIX}.${role}`;
    const existing = this.storage.getItem(key);
    if (existing) return existing;
    const created = newDeviceUid();
    this.storage.setItem(key, created);
    return created;
  }

  /** Only present once that role has linked this browser — a parent has none. */
  readDeviceId(role: QurbRole): string | null {
    return this.storage.getItem(`${DEVICE_KEY_PREFIX}.${role}`);
  }

  clearDeviceId(): void {
    for (const role of ROLES) this.storage.removeItem(`${DEVICE_KEY_PREFIX}.${role}`);
  }

  /** Matches `QurbAuthRepository.logout`: the device link goes with the token. */
  clear(): void {
    for (const key of Object.values(KEYS)) this.storage.removeItem(key);
    this.clearDeviceId();
    this.session.set(null);
  }

  /**
   * `mock-token-*` is minted by the local backend only. Once the app runs live
   * that token belongs to no server account, so the session is dropped instead
   * of triggering a 401 on the first real call.
   */
  dropMockSession(): void {
    if (this.session()?.token.startsWith('mock-token-')) this.clear();
  }

  private readSession(): QurbSession | null {
    const token = this.storage.getItem(KEYS.token);
    if (!token) return null;
    const role = this.storage.getItem(KEYS.role);
    const profile = readProfile(this.storage.getItem(KEYS.profile));
    return {
      token,
      refreshToken: this.storage.getItem(KEYS.refresh),
      userId: this.storage.getItem(KEYS.userId) ?? '',
      role: role === 'child' ? 'child' : 'parent',
      ...profile,
    };
  }
}

function readProfile(raw: string | null): StoredProfile {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as StoredProfile) : {};
  } catch {
    return {};
  }
}

function newDeviceUid(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return `web-${uuid ?? Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

function injectStorage(): Storage {
  // Guarded because unit tests may run without a DOM-backed localStorage.
  try {
    return window.localStorage;
  } catch {
    return memoryStorage();
  }
}

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    clear: () => map.clear(),
  };
}
