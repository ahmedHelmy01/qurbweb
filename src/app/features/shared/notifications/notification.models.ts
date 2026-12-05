/**
 * The one notification row shape: the family feed (`GET /notifications`) and
 * the child's own feed (`GET /child/notifications`) answer with the same fields,
 * so the card, the filter and the store all speak this type instead of two.
 */
export interface FeedRow {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  /** Null when the server sent no category; such rows only show under «الكل». */
  readonly category: string | null;
  readonly createdAt: string | null;
  readonly isRead: boolean;
}
