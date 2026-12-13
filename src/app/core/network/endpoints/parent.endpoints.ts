/// Parent `api/v1` endpoints — mirrors
/// `lib/core/network/endpoints/parent_endpoints.dart`. Paths take ids as
/// arguments so the call site reads like the Dart client.
export const parentEndpoints = {
  children: 'api/v1/children',
  childDetails: (childId: string) => `api/v1/children/${childId}`,
  childInviteCode: (childId: string) => `api/v1/children/${childId}/invite-code`,
  regenerateInviteCode: (childId: string) => `api/v1/children/${childId}/invite-code/regenerate`,
  childDevices: (childId: string) => `api/v1/children/${childId}/devices`,
  detachDevice: (deviceId: string) => `api/v1/devices/${deviceId}`,
  childChecklist: (childId: string) => `api/v1/children/${childId}/checklist`,
  tasks: 'api/v1/tasks',
  task: (id: string) => `api/v1/tasks/${id}`,
  requestChildLocation: (childId: string) => `api/v1/children/${childId}/request-location`,
  childLocation: (childId: string) => `api/v1/children/${childId}/location`,
  locationRequestStatus: (requestId: string) => `api/v1/location-requests/${requestId}`,
  childCrossings: (childId: string) => `api/v1/children/${childId}/geofence-events`,
  familyCoordinates: 'api/v1/family/coordinates',
  places: 'api/v1/places',
  place: (id: string) => `api/v1/places/${id}`,
  logHifzForChild: (childId: string) => `api/v1/children/${childId}/memorization`,
  hifzHistory: (childId: string) => `api/v1/children/${childId}/memorization/logs`,
  childAchievements: (childId: string) => `api/v1/children/${childId}/achievements`,
  /** The family catalogue; `?child_id=` narrows it to one child. */
  rewards: 'api/v1/rewards',
  reward: (id: string) => `api/v1/rewards/${id}`,
  rewardRequests: 'api/v1/reward-requests',
  rewardRequest: (requestId: string) => `api/v1/reward-requests/${requestId}`,
  /** `POST {status: approved|rejected}` — the only verb the real API answers. */
  decideRewardRequest: (requestId: string) => `api/v1/reward-requests/${requestId}/decide`,
  childDream: (childId: string) => `api/v1/children/${childId}/dream`,
  childStudy: (childId: string) => `api/v1/children/${childId}/study`,
  childSports: (childId: string) => `api/v1/children/${childId}/sports`,
  childStudyHistory: (childId: string) => `api/v1/children/${childId}/study/logs`,
  childSportHistory: (childId: string) => `api/v1/children/${childId}/sports/logs`,
  subjects: 'api/v1/subjects',
  sportTypes: 'api/v1/sport-types',
  childReport: (childId: string) => `api/v1/reports/children/${childId}`,
  /** `PATCH api/v1/me/device` — the parent's own push token binding. */
  updateMyDevice: 'api/v1/me/device',
  sportSchedules: 'api/v1/sport-schedules',
  sportSchedule: (id: string) => `api/v1/sport-schedules/${id}`,
  familyMessages: 'api/v1/family/messages',
  childWallet: (childId: string) => `api/v1/children/${childId}/wallet`,
  /** `idempotency_key` travels in the body, and the header too. */
  chargeWallet: (childId: string) => `api/v1/children/${childId}/wallet/topup`,
  spendWallet: (childId: string) => `api/v1/children/${childId}/wallet/spend`,
  adjustWallet: (childId: string) => `api/v1/children/${childId}/wallet/adjust`,
  walletReport: (childId: string) => `api/v1/children/${childId}/wallet/report`,
  walletSettings: (childId: string) => `api/v1/children/${childId}/wallet/settings`,
  weeklyReport: 'api/v1/reports/weekly',
  monthlyReport: 'api/v1/reports/monthly',
  dashboard: 'api/v1/dashboard',
  notifications: 'api/v1/notifications',
  markAllNotificationsRead: 'api/v1/notifications/read-all',
  markNotificationRead: (id: string) => `api/v1/notifications/${id}/read`,
  familyMembers: 'api/v1/family/members',
  /** One member detaches with `DELETE family/members/{id}`. */
  familyMember: (id: string) => `api/v1/family/members/${id}`,
  /** `GET` reads the family's zone, `PUT {timezone}` writes it. */
  familyTimezone: 'api/v1/family/timezone',
  /** The one active invite: `GET` reads it, `POST` makes it, `DELETE` cancels it. */
  coParentInvite: 'api/v1/family/co-parent-invite',
} as const;
