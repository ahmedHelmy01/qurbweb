import { asRecord, listAt, mergeWrapper, opt, pick, rowsOf, str } from '../../../core/network/json';
import { ChildDream } from './dream.models';

/**
 * The dream reads, field-for-field the way `child_models.dart` reads them: several
 * aliases per value, and nothing invented when the server stayed quiet. Both the
 * child's own read and the parent's per-child read go through these two functions.
 */

const dream = (payload: unknown): ChildDream | null => {
  const outer = mergeWrapper(payload);
  const inner = outer['dream'] ?? outer['active_dream'];
  const map = asRecord(inner && typeof inner === 'object' ? inner : outer);
  const title = str(pick(map, ['title', 'custom_title', 'name']));
  const id = str(pick(map, ['id', 'dream_template_id', 'dream_id', 'template_id']));
  return title === '' && id === ''
    ? null
    : {
        id,
        title,
        emoji: opt(pick(map, ['icon_emoji', 'custom_icon', 'emoji', 'icon'])),
        description: opt(pick(map, ['description', 'subtitle'])),
      };
};

export function parseDreamTemplates(payload: unknown): ChildDream[] {
  const rows =
    listAt(payload).length > 0
      ? listAt(payload)
      : rowsOf(payload, 'templates').length > 0
        ? rowsOf(payload, 'templates')
        : rowsOf(payload, 'dream_templates');
  return rows.map(dream).filter((row): row is ChildDream => row !== null);
}

/** A child that has not picked a dream yet answers with an empty object. */
export function parseActiveDream(payload: unknown): ChildDream | null {
  return dream(payload);
}
