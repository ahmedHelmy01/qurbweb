import { PortedLocaleKeys } from './locale-keys.ported';
import { ar } from './dictionary.ar';

/// The dotted keys ported straight from the Flutter app are generated
/// (`locale-keys.ported.ts`). These are the strings this build adds on top, and
/// they follow the same `group.leaf` shape so a key copied from Dart still works.
const WebLocaleKeys = {
  common: {
    appTagline: 'common.app_tagline',
    language: 'common.language',
    loggingOut: 'common.logging_out',
    showPassword: 'common.show_password',
    hidePassword: 'common.hide_password',
  },
  // The Flutter client has the repository call but no join screen yet.
  coParent: {
    title: 'co_parent.title',
    subtitle: 'co_parent.subtitle',
    codeHint: 'co_parent.code_hint',
    codeRequired: 'co_parent.code_required',
    joinButton: 'co_parent.join_button',
    joined: 'co_parent.joined',
  },
  // The web P1 landing card; the Flutter app shows these fields inside its tabs.
  account: {
    title: 'account.title',
    subtitle: 'account.subtitle',
    roleParent: 'account.role_parent',
    roleChild: 'account.role_child',
    phone: 'account.phone',
    timezone: 'account.timezone',
    deviceId: 'account.device_id',
    loadError: 'account.load_error',
    health: 'account.health',
    healthOk: 'account.health_ok',
    healthDown: 'account.health_down',
    logoutConfirm: 'account.logout_confirm',
  },
  // The web nav deck — Flutter's bottom nav has no equivalent strings.
  nav: {
    expand: 'nav.expand',
    collapse: 'nav.collapse',
    search: 'nav.search',
    noMatch: 'nav.no_match',
    groupFollow: 'nav.group_follow',
    groupFamily: 'nav.group_family',
    groupToday: 'nav.group_today',
    groupMine: 'nav.group_mine',
    groupAccount: 'nav.group_account',
  },
  mockFallback: {
    title: 'mock_fallback.title',
    body: 'mock_fallback.body',
  },
  // Flutter's add-reward sheet ignores an empty name; the web form says why.
  parentRewardForm: {
    nameRequired: 'parent_reward.name_required',
  },
  // The manage-children tile shows fields Flutter keeps on other screens.
  parentChildCard: {
    birthDate: 'parent_child.birth_date',
    genderLabel: 'parent_child.gender',
    detailsPending: 'parent_child.details_pending',
    inviteCode: 'parent_child.invite_code',
  },
  // The parent's on-behalf log sheets pick from a catalogue; Flutter labels the
  // sport picker with the child's own question («لعبت إيه؟»), which reads wrong here.
  parentSessions: {
    sportLabel: 'parent_sessions.sport_label',
  },
  // Flutter folds the family payload per child; the web also reads the child's
  // own `reports/children/{id}` answer.
  parentReports: {
    serverSection: 'parent_reports.server_section',
  },
  // The Flutter screen has no failure copy for these calls; the web names them.
  security: {
    devicesEmpty: 'security.devices_empty',
    detach: 'security.detach',
    detachDone: 'security.detach_done',
    lastSeen: 'security.last_seen',
    ip: 'security.ip',
  },
  // The routes exist but Flutter never shipped a chat screen, so no key was ported.
  chat: {
    title: 'chat.title',
    subtitle: 'chat.subtitle',
    empty: 'chat.empty',
    you: 'chat.you',
    loadError: 'chat.load_error',
    sendError: 'chat.send_error',
  },
  // Same story for the family page: the paths are declared in Dart, the labels
  // were never written because no screen consumed them.
  parentFamily: {
    title: 'parent_family.title',
    subtitle: 'parent_family.subtitle',
    timezoneSection: 'parent_family.timezone_section',
    timezoneHint: 'parent_family.timezone_hint',
    timezoneSave: 'parent_family.timezone_save',
    timezoneSaved: 'parent_family.timezone_saved',
    timezoneRequired: 'parent_family.timezone_required',
    membersSection: 'parent_family.members_section',
    membersEmpty: 'parent_family.members_empty',
    removeMember: 'parent_family.remove_member',
    removeConfirm: 'parent_family.remove_confirm',
    memberRemoved: 'parent_family.member_removed',
    roleCoParent: 'parent_family.role_co_parent',
    inviteSection: 'parent_family.invite_section',
    inviteHint: 'parent_family.invite_hint',
    inviteEmpty: 'parent_family.invite_empty',
    inviteEmail: 'parent_family.invite_email',
    inviteGenerate: 'parent_family.invite_generate',
    inviteCreated: 'parent_family.invite_created',
    inviteCancel: 'parent_family.invite_cancel',
    inviteCancelled: 'parent_family.invite_cancelled',
    inviteExpires: 'parent_family.invite_expires',
    invitedFor: 'parent_family.invited_for',
    inviteStatus: 'parent_family.invite_status',
    loadError: 'parent_family.load_error',
    timezoneError: 'parent_family.timezone_error',
    inviteError: 'parent_family.invite_error',
    cancelError: 'parent_family.cancel_error',
    memberError: 'parent_family.member_error',
  },
  // `child/sync/batch` exists on the server and the app has an outbox, but
  // neither ships a screen for the queue — the web names these rows.
  childOutbox: {
    section: 'child_outbox.section',
    hint: 'child_outbox.hint',
    count: 'child_outbox.count',
    retry: 'child_outbox.retry',
    retrying: 'child_outbox.retrying',
    flushDone: 'child_outbox.flush_done',
    flushError: 'child_outbox.flush_error',
    queued: 'child_outbox.queued',
  },
  offline: {
    title: 'offline.title',
    subtitle: 'offline.subtitle',
  },
  securityGuard: {
    unsafeText: 'security.unsafe_text',
    badUrl: 'security.bad_url',
    badEmail: 'security.bad_email',
  },
} as const;

export const LocaleKeys = {
  ...PortedLocaleKeys,
  common: { ...PortedLocaleKeys.common, ...WebLocaleKeys.common },
  coParent: WebLocaleKeys.coParent,
  account: WebLocaleKeys.account,
  nav: WebLocaleKeys.nav,
  mockFallback: WebLocaleKeys.mockFallback,
  parentRewardForm: WebLocaleKeys.parentRewardForm,
  parentChildCard: WebLocaleKeys.parentChildCard,
  parentSessions: { ...PortedLocaleKeys.parentSessions, ...WebLocaleKeys.parentSessions },
  parentReports: { ...PortedLocaleKeys.parentReports, ...WebLocaleKeys.parentReports },
  security: WebLocaleKeys.security,
  chat: WebLocaleKeys.chat,
  parentFamily: WebLocaleKeys.parentFamily,
  childOutbox: WebLocaleKeys.childOutbox,
  offline: WebLocaleKeys.offline,
  securityGuard: WebLocaleKeys.securityGuard,
} as const;

/**
 * Every dotted key the dictionaries answer for. The Arabic file is the source:
 * `dictionary.en.ts` has to cover the same set, which the i18n tests assert.
 */
export type LocaleKey = keyof typeof ar;
