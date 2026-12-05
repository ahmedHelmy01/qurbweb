export type QurbRole = 'parent' | 'child';

export interface QurbSession {
  token: string;
  refreshToken?: string | null;
  userId: string;
  role: QurbRole;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  avatarEmoji?: string | null;
  timezone?: string | null;
}

type JsonMap = Record<string, unknown>;

function asMap(value: unknown): JsonMap | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as JsonMap;
  }
  return null;
}

function str(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value);
  return text === '' ? null : text;
}

/**
 * Accepts both flat and `{ data: {...} }` wrapped payloads, with
 * `token`/`access_token` and `user`/`id` key variants.
 * Live shape: `{ token, user: { id, name, email, phone, role, avatar_emoji, timezone } }`.
 */
export function parseQurbSession(payload: unknown, role: QurbRole): QurbSession {
  const outer = asMap(payload) ?? {};
  const root = asMap(outer['data']) ?? outer;
  const user = asMap(root['user']);

  const userId =
    str(root['user_id']) ??
    str(root['userId']) ??
    str(user?.['id']) ??
    str(user?.['user_id']) ??
    str(root['id']) ??
    '';

  return {
    token: str(root['token']) ?? str(root['access_token']) ?? str(root['accessToken']) ?? '',
    refreshToken: str(root['refresh_token']) ?? str(root['refreshToken']),
    userId,
    role,
    name: str(user?.['name']) ?? str(root['name']),
    email: str(user?.['email']) ?? str(root['email']),
    phone: str(user?.['phone']) ?? str(root['phone']),
    avatarEmoji: str(user?.['avatar_emoji']) ?? str(root['avatar_emoji']),
    timezone: str(user?.['timezone']) ?? str(root['timezone']),
  };
}

export function hasSessionToken(session: QurbSession | null): session is QurbSession {
  return !!session && session.token.length > 0;
}

/** The identity fields `GET /me` and `GET /child/profile` answer with. */
export interface QurbIdentity {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  avatarEmoji?: string | null;
  timezone?: string | null;
}

export function parseIdentity(payload: unknown): QurbIdentity {
  const outer = asMap(payload) ?? {};
  const root = asMap(outer['data']) ?? outer;
  const user = asMap(root['user']) ?? root;

  return {
    name: str(user['name']),
    email: str(user['email']),
    phone: str(user['phone']),
    avatarEmoji: str(user['avatar_emoji']),
    timezone: str(user['timezone']),
  };
}
