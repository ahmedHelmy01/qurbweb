/// Qurb Auth Endpoints — `api/v1`
/// Mirrors lib/core/network/endpoints/qurb_auth_endpoints.dart
export const authEndpoints = {
  parentRegister: 'api/v1/auth/register',
  parentLogin: 'api/v1/auth/login',
  parentLogout: 'api/v1/auth/logout',

  /** Second parent accepts a co-parent invite code and gets a full parent account. */
  coParentAccept: 'api/v1/auth/co-parent/accept',

  /** Child links its device. Body: `code`, `device_uid`, `platform`. */
  redeemCode: 'api/v1/auth/child/redeem-code',
} as const;
