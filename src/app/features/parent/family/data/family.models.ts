import {
  Json,
  asRecord,
  isRecord,
  opt,
  pick,
  root,
  rowsOf,
  str,
} from '../../../../core/network/json';

/**
 * `api/v1/family/*` reads. The live answers for these paths sit behind a family
 * token, so every field goes through the same alias chains the ported Dart
 * models use, and the response shape we propose.
 */

/** The one active co-parent invite — `null` means the family has none. */
export interface CoParentInvite {
  readonly code: string;
  readonly email: string | null;
  readonly expiresAt: string | null;
  readonly status: string | null;
}

const ZONE_KEYS = ['timezone', 'time_zone', 'tz', 'zone'];
const INVITE_KEYS = ['invite', 'co_parent_invite', 'coParentInvite'];
const CODE_KEYS = ['code', 'invite_code', 'token'];
const EMAIL_KEYS = ['email', 'invitee_email', 'user_email'];
const EXPIRY_KEYS = ['expires_at', 'valid_until', 'expiry_date', 'expires'];
const STATUS_KEYS = ['status', 'state'];

/** `Africa/Cairo` — from an object, from `{ data: '…' }`, or from a bare string. */
export function parseTimezone(payload: unknown): string {
  const holder = root(payload);
  const named = pick(holder, ZONE_KEYS);
  if (named !== undefined) return str(named);
  if (typeof holder['data'] === 'string') return str(holder['data']);
  return typeof payload === 'string' ? payload : '';
}

/** The invite under any of its candidates, or the first row of a list. */
export function parseInvite(payload: unknown): CoParentInvite | null {
  const row = inviteRow(payload);
  if (!row) return null;

  const code = str(pick(row, CODE_KEYS)).trim();
  if (code === '') return null;
  return {
    code,
    email: opt(pick(row, EMAIL_KEYS)),
    expiresAt: opt(pick(row, EXPIRY_KEYS)),
    status: opt(pick(row, STATUS_KEYS)),
  };
}

function inviteRow(payload: unknown): Json | null {
  const listed = rowsOf(payload, 'invites');
  if (listed.length > 0) return listed[0] ?? null;

  const holder = root(payload);
  for (const key of INVITE_KEYS) if (isRecord(holder[key])) return holder[key] as Json;

  const bare = asRecord(payload);
  if (pick(bare, CODE_KEYS) !== undefined) return bare;
  return holder === bare ? null : holder;
}
