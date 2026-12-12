/// Shared + `me/*` endpoints — both flavors call these.
/// Mirrors shared_endpoints.dart and the `me` block of parent_endpoints.dart.
export const sharedEndpoints = {
  /** No auth. Splash uses it to tell "no internet" apart from "server down". */
  health: 'api/v1/health',
  appConfig: 'api/v1/app-config',
  settings: 'api/v1/me/settings',
  profile: 'api/v1/me',
  changePassword: 'api/v1/me/password',
  devices: 'api/v1/me/devices',
  securityLog: 'api/v1/me/security',
  /** Auth is required even though the questions are public. */
  faqs: 'api/v1/faqs',
  /** `POST {stars, app_version, comment?}` — the backend needs the version. */
  rateApp: 'api/v1/app/rating',
  /** `GET ?date=yyyy-MM-dd` (optional). Auth required, like the app's read. */
  prayerTimes: 'api/v1/prayer-times',
  /** `GET` — 114 surahs `{number, name, ayah_count}`. */
  quranSurahs: 'api/v1/quran-surahs',
} as const;

/// Child reads its own data — no `{child_id}` in the path, and every call also
/// carries the `X-Device-Uid` header. Mirrors `child_endpoints.dart`.
const C = 'api/v1/child';
export const childEndpoints = {
  profile: `${C}/profile`,
  /** Update this device (FCM token, name, ...). PATCH. */
  updateDevice: `${C}/device`,
  checklist: `${C}/checklist`,
  logPrayer: `${C}/prayers`,
  completeTask: (instanceId: string) => `${C}/tasks/${instanceId}/complete`,
  /** Pending parent requests — the read path used when no push arrives. GET. */
  locationRequests: `${C}/location-requests`,
  ackLocationRequest: (requestId: string) => `${C}/location-requests/${requestId}/ack`,
  respondLocationRequest: (requestId: string) => `${C}/location-requests/${requestId}/respond`,
  locationRequest: (requestId: string) => `${C}/location-requests/${requestId}`,
  /** Publishes the child's current position on explicit tap (foreground only). */
  updateLocation: `${C}/location`,
  saveHomeAddress: `${C}/places/home`,
  /** Family places + own places (~20 cap for OS geofences). GET. */
  monitoredPlaces: `${C}/places`,
  /** Enter/exit is the server's call, so a crossing is its own POST. */
  reportCrossing: `${C}/geofence`,
  logHifz: `${C}/memorization`,
  logStudy: `${C}/study`,
  logSport: `${C}/sports`,
  hifzHistory: `${C}/memorization/logs`,
  studyHistory: `${C}/study/logs`,
  sportHistory: `${C}/sports/logs`,
  subjects: `${C}/subjects`,
  subject: (id: string) => `${C}/subjects/${id}`,
  sportTypes: `${C}/sport-types`,
  sportType: (id: string) => `${C}/sport-types/${id}`,
  offlineBatch: `${C}/sync/batch`,
  wallet: `${C}/wallet`,
  logSpending: `${C}/wallet/spend`,
  walletReport: `${C}/wallet/report`,
  rewards: `${C}/rewards`,
  requestReward: (rewardId: string) => `${C}/rewards/${rewardId}/request`,
  /** The child cancels a pending request with a DELETE on this path. */
  cancelRewardRequest: (requestId: string) => `${C}/reward-requests/${requestId}`,
  achievements: `${C}/achievements`,
  activeDream: `${C}/dream`,
  /** `POST {dream_template_id}` onto the same path picks or changes the dream. */
  selectDream: `${C}/dream`,
  dreamTemplates: 'api/v1/dreams/templates',
  notifications: `${C}/notifications`,
  markNotificationRead: (id: string) => `${C}/notifications/${id}/read`,
  conversations: `${C}/messages`,
} as const;
