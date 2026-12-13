import {
  Json,
  asList,
  isRecord,
  listAt,
  pick,
  root,
  rowsOf,
  str,
} from '../../../../core/network/json';

/**
 * One line of the family thread. The route is live but sits behind auth, and a
 * parent's thread can carry messages from more than one child — so the row
 * keeps the sender's id as well as the name the server sent.
 */
export interface ChatMessage {
  readonly id: string;
  readonly text: string;
  readonly senderRole: string;
  readonly senderId: string;
  readonly senderName: string;
  readonly createdAt: string;
}

const TEXT_KEYS = ['message', 'body', 'text', 'content'] as const;
const ROLE_KEYS = ['sender_role', 'role', 'from', 'sender'] as const;
const ID_KEYS = ['sender_id', 'from_user_id', 'user_id', 'child_id'] as const;
const NAME_KEYS = ['sender_name', 'from_name', 'child_name', 'user_name', 'name'] as const;
const DATE_KEYS = ['created_at', 'sent_at', 'time', 'timestamp'] as const;

/** `wrapped({messages})`, a bare list or `{data: […]}` — sorted oldest to newest. */
export function parseChatMessages(payload: unknown): ChatMessage[] {
  const bare = asList(payload);
  const named = rowsOf(payload, 'messages');
  const rows = bare.length ? bare : named.length ? named : listAt(payload);
  return rows
    .map(messageFrom)
    .filter((message) => message.text !== '')
    .sort(compareChronologically);
}

function compareChronologically(a: ChatMessage, b: ChatMessage): number {
  const at = Date.parse(a.createdAt);
  const bt = Date.parse(b.createdAt);
  if (Number.isFinite(at) && Number.isFinite(bt) && at !== bt) {
    return at - bt;
  }
  if (/^\d+$/.test(a.id) && /^\d+$/.test(b.id)) {
    const diff = Number(a.id) - Number(b.id);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** The row a POST echoes back, or `null` when the server answers with nothing. */
export function parseSentMessage(payload: unknown): ChatMessage | null {
  const holder = root(payload);
  // The live route wraps the echo in `family_message`.
  const row = [holder['family_message'], holder['message'], holder].find(isRecord);
  if (!row) return null;
  const message = messageFrom(row);
  return message.text === '' ? null : message;
}

function messageFrom(row: Json): ChatMessage {
  return {
    id: str(pick(row, ['id', 'uuid']), ''),
    text: str(pick(row, TEXT_KEYS)).trim(),
    // No default role: guessing «parent» made every row look like the reader's
    // own message, so nobody's name was ever drawn.
    senderRole: str(pick(row, ROLE_KEYS)).trim(),
    senderId: str(pick(row, ID_KEYS)).trim(),
    senderName: str(pick(row, NAME_KEYS)).trim(),
    createdAt: str(pick(row, DATE_KEYS)),
  };
}
