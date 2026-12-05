import { Json, asRecord, isRecord, root, str } from '../../../core/network/json';
import { CreatedChild } from './parent.models';
import { parseChildDetails } from './parent.parsers';

/**
 * The invite-code reads of `children_remote.dart` / `children_repository.dart`.
 * The live server wraps the code (`{invite_code: {code: …}}`), a freshly created
 * child answers it flat, and every spelling has been seen in the wild — so the
 * walk below is the Dart `_codeOf` step for step, and a code that comes back
 * empty is a failure, not an empty box on screen.
 */
const CODE_KEYS = ['code', 'invite_code', 'inviteCode'];

export function parseInviteCode(payload: unknown): string | null {
  const map = asRecord(payload);
  for (const holder of [map, asRecord(map['data']), asRecord(map['invite_code'])]) {
    const code = codeOf(holder);
    if (code !== null) return code;
  }
  return null;
}

/** A `code` value is either the string itself or another map that carries it. */
function codeOf(holder: Json): string | null {
  for (const key of CODE_KEYS) {
    const value = holder[key];
    if (isRecord(value)) {
      const nested = str(value['code']);
      if (nested !== '') return nested;
      continue;
    }
    const text = value === null || value === undefined ? '' : String(value);
    if (text !== '') return text;
  }
  return null;
}

/** `addChild`: the created record and its code both ride in the same answer. */
export function parseCreatedChild(payload: unknown): CreatedChild {
  return { child: parseChildDetails(root(payload)), inviteCode: parseInviteCode(payload) };
}
