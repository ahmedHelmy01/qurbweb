import { asList, num, pick, root } from '../../../core/network/json';

/**
 * The batch answer, reduced to what the client can act on: the positions in the
 * ops array the server did **not** take. A `200` with nothing per operation is
 * read as "all of them landed", which is what a batch endpoint means.
 */
export interface SyncBatch {
  readonly failed: readonly number[];
}

/// `child/sync/batch` has no shipped contract yet, so every spelling the Laravel
/// side could plausibly answer with is read: a list of refused indexes, or one
/// result row per op carrying its own verdict.
const FAILED_KEYS = ['failed', 'rejected', 'failures', 'errors'] as const;
const RESULT_KEYS = ['results', 'ops', 'items', 'entries'] as const;
const INDEX_KEYS = ['index', 'i', 'position', 'op_index'] as const;
const OK_KEYS = ['ok', 'success', 'accepted', 'applied'] as const;
const STATUS_KEYS = ['status', 'state', 'result'] as const;

export function parseSyncBatch(payload: unknown): SyncBatch {
  const inner = root(payload);
  const failed = new Set<number>();

  for (const key of FAILED_KEYS) {
    const list = Array.isArray(inner[key]) ? inner[key] : [];
    list.forEach((row, position) => failed.add(opIndex(row, position)));
  }

  for (const key of RESULT_KEYS) {
    const rows = asList(inner[key]);
    if (rows.length === 0) continue;
    rows.forEach((row, position) => {
      if (!acceptedRow(row)) failed.add(opIndex(row, position));
    });
    break;
  }

  return { failed: [...failed].sort((a, b) => a - b) };
}

/** A refused row names its op — by key, by bare number, or by where it sits. */
function opIndex(value: unknown, position: number): number {
  if (typeof value === 'object' && value !== null) {
    return num(pick(value as Record<string, unknown>, INDEX_KEYS), position);
  }
  return num(value, position);
}

/** A row that does not speak is a row the server took; only a refusal drops. */
function acceptedRow(row: Record<string, unknown>): boolean {
  const flag = pick(row, OK_KEYS);
  if (flag !== undefined) return flag === true || flag === 1 || flag === 'true';
  const status = String(pick(row, STATUS_KEYS) ?? '')
    .toLowerCase()
    .trim();
  return status !== 'failed' && status !== 'error' && status !== 'rejected';
}
