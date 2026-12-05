/**
 * The dream shape both sides read — `features/shared/dream/domain/dream_models.dart`
 * in Flutter. The parent's `GET children/{id}/dream` and the child's
 * `GET child/dream` answer the same card, so it lives here and not under `child/`.
 */

/** A dream card — the template list and the child's chosen one share this shape. */
export interface ChildDream {
  readonly id: string;
  readonly title: string;
  readonly emoji: string | null;
  readonly description: string | null;
}
