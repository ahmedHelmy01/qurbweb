import { portedEn } from './dictionary.ported';

/// English twin of `dictionary.ar.ts`: same generated keys, same web-only extras.
export const en = {
  ...portedEn,

  'common.app_tagline': 'Family tracking',
  // The live backend enforces 8 characters; the ported Flutter copy still says 6.
  'parent_auth.password_min_length': 'Password must be at least 8 characters',
  'common.language': 'Language',
  'common.logging_out': 'Logging out…',
  'common.show_password': 'Show password',
  'common.hide_password': 'Hide password',

  'co_parent.title': 'Join as a second parent',
  'co_parent.subtitle': 'Enter the invite code you received and you get the same family access 🤝',
  'co_parent.code_hint': 'The invite code you received',
  'co_parent.code_required': 'Enter the invite code',
  'co_parent.join_button': 'Join the family',
  'co_parent.joined': 'You joined the family ✅',

  'account.title': 'My account',
  'account.subtitle': 'These are your details as stored on the server',
  'account.role_parent': 'Guardian',
  'account.role_child': 'Child',
  'account.phone': 'Phone',
  'account.timezone': 'Timezone',
  'account.device_id': 'Device id',
  'account.load_error': 'Could not load your profile — check the connection',
  'account.health': 'Server status',
  'account.health_ok': 'Server is up ✅',
  'account.health_down': 'Server is not responding right now',
  'account.logout_confirm': 'Are you sure you want to log out?',

  'nav.expand': 'Expand menu',
  'nav.collapse': 'Collapse menu',
  'nav.search': 'Find a screen',
  'nav.no_match': 'No screen by that name',
  'nav.group_follow': 'Follow-up',
  'nav.group_family': 'Family & progress',
  'nav.group_today': 'Today',
  'nav.group_mine': 'My stuff',
  'nav.group_account': 'My account',

  // Flutter's add-reward sheet ignores an empty name; the web says why instead.
  'parent_reward.name_required': 'Enter the reward name',

  'parent_child.birth_date': 'Birth date',
  'parent_child.gender': 'Gender',
  'parent_child.details_pending': 'Loading child details…',
  'parent_child.invite_code': 'Invite code',

  'parent_sessions.sport_label': 'Sport',

  'parent_reports.server_section': 'Picked child, straight from the server',

  'security.devices_empty': 'No other devices are signed into this account',
  'security.detach': 'Detach this device',
  'security.detach_done': 'Device detached ✅',
  'security.last_seen': 'Last seen',
  'security.ip': 'IP address',

  // The message routes are live but no client shipped a screen for them, so the
  // web names this group first.
  'chat.title': 'Family messages',
  'chat.subtitle': 'Parents and kids in one thread',
  'chat.empty': 'No messages yet — send the first one 👋',
  'chat.you': 'You',
  'chat.load_error': 'Could not read the messages — check your connection',
  'chat.send_error': 'Could not send the message',

  'parent_family.title': 'Family',
  'parent_family.subtitle': 'Timezone, co-parents and invites',
  'parent_family.timezone_section': 'Family timezone',
  'parent_family.timezone_hint': 'Prayer times and reminders follow it for everyone',
  'parent_family.timezone_save': 'Save zone',
  'parent_family.timezone_saved': 'Timezone saved ✅',
  'parent_family.timezone_required': 'Type a timezone like Africa/Cairo',
  'parent_family.members_section': 'Family members',
  'parent_family.members_empty': 'No members came back from the server',
  'parent_family.remove_member': 'Remove',
  'parent_family.remove_confirm': 'This member loses access to the family — sure?',
  'parent_family.member_removed': 'Removed from the family',
  'parent_family.role_co_parent': 'Co-parent',
  'parent_family.invite_section': 'Co-parent invite',
  'parent_family.invite_hint': 'Give them this code to join with the same rights',
  'parent_family.invite_empty': 'No active invite',
  'parent_family.invite_email': 'Their email (optional)',
  'parent_family.invite_generate': 'Create invite',
  'parent_family.invite_created': 'Invite created ✅',
  'parent_family.invite_cancel': 'Cancel invite',
  'parent_family.invite_cancelled': 'Invite cancelled',
  'parent_family.invite_expires': 'Expires',
  'parent_family.invited_for': 'For',
  'parent_family.invite_status': 'Status',
  'parent_family.load_error': 'Could not read the family data — check your connection',
  'parent_family.timezone_error': 'Could not save the timezone',
  'parent_family.invite_error': 'Could not create the invite',
  'parent_family.cancel_error': 'Could not cancel the invite',
  'parent_family.member_error': 'Could not remove the member',

  'child_outbox.section': 'Waiting for the internet',
  'child_outbox.hint': 'These logs are stored on this device and upload when the network returns',
  'child_outbox.count': '{count} operations waiting',
  'child_outbox.retry': 'Send now',
  'child_outbox.retrying': 'Uploading...',
  'child_outbox.flush_done': 'Uploaded {count} operations ✅',
  'child_outbox.flush_error': 'Could not upload — still saved on this device',
  'child_outbox.queued': 'Saved on this device — it uploads when the internet returns',

  'mock_fallback.title': 'Local simulation — the backend has not shipped this service yet',
  'mock_fallback.body':
    'What you see comes from: {services} — this response is not from the server',

  'offline.title': 'No internet connection',
  'offline.subtitle':
    'Check your connection — anything saved on this device uploads when the network returns',

  'security.unsafe_text':
    'That text contains disallowed markup or commands — type without tags or scripts',
  'security.bad_url': 'That link is not allowed',
  'security.bad_email': 'Enter a valid email address',
} as const;
