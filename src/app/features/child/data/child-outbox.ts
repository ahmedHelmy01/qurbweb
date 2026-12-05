import { ProgressKind } from './child-progress.parsers';

type Body = Record<string, unknown>;

/**
 * The web twin of `child_outbox.dart`: the three ledgers the child writes into
 * itself, the exact body that failed, and when it gave up. Money never enters —
 * the Dart outbox excludes the wallet on purpose, and so does this one.
 */
export interface PendingOp {
  readonly kind: ProgressKind;
  readonly payload: Body;
  readonly queuedAt: string;
}

/// `ChildOutbox` in Dart keeps one SharedPreferences key and drops the oldest
/// entry past 20 ops; the web keeps both rules so the two devices agree.
const STORAGE_KEY = 'child_outbox';
const MAX_OPS = 20;
const KINDS: readonly ProgressKind[] = ['hifz', 'study', 'sport'];

/** The shape one op is stored and sent in — `{kind, payload, queued_at}`. */
export interface ServerOp {
  readonly kind: ProgressKind;
  readonly payload: Body;
  readonly queued_at: string;
}

export const childOutbox = {
  read(): PendingOp[] {
    const raw = storage().getItem(STORAGE_KEY);
    if (!raw) return [];
    try {
      const rows: unknown = JSON.parse(raw);
      if (!Array.isArray(rows)) return [];
      return rows.map(opFromJson).filter((op): op is PendingOp => op !== null);
    } catch {
      return [];
    }
  },

  write(ops: readonly PendingOp[]): PendingOp[] {
    const kept = ops.slice(-MAX_OPS);
    storage().setItem(STORAGE_KEY, JSON.stringify(kept.map(toServerOp)));
    return childOutbox.read();
  },

  /** The whole queue after appending, so the caller can set its signal from it. */
  enqueue(kind: ProgressKind, payload: Body): PendingOp[] {
    if (!KINDS.includes(kind)) return childOutbox.read();
    return childOutbox.write([...childOutbox.read(), { kind, payload, queuedAt: now() }]);
  },

  clear(): void {
    childOutbox.write([]);
  },
};

/** `PendingOp.fromJson`: a row with an unknown ledger or no payload is dropped. */
function opFromJson(value: unknown): PendingOp | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const row = value as Body;
  const kind = String(row['kind'] ?? '');
  const payload = row['payload'];
  if (!KINDS.includes(kind as ProgressKind)) return null;
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return null;
  const queuedAt = typeof row['queued_at'] === 'string' ? row['queued_at'] : now();
  return { kind: kind as ProgressKind, payload: payload as Body, queuedAt };
}

export const toServerOp = (op: PendingOp): ServerOp => ({
  kind: op.kind,
  payload: op.payload,
  queued_at: op.queuedAt,
});

const now = (): string => new Date().toISOString();

function storage(): Storage {
  // Guarded because unit tests may run without a DOM-backed localStorage.
  try {
    return window.localStorage;
  } catch {
    return memoryStorage();
  }
}

let fallback: Storage | null = null;

function memoryStorage(): Storage {
  fallback ??= new MemoryStore();
  return fallback;
}

class MemoryStore implements Storage {
  private readonly rows = new Map<string, string>();

  get length(): number {
    return this.rows.size;
  }

  getItem(key: string): string | null {
    return this.rows.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.rows.set(key, value);
  }

  removeItem(key: string): void {
    this.rows.delete(key);
  }

  clear(): void {
    this.rows.clear();
  }

  key(index: number): string | null {
    return [...this.rows.keys()][index] ?? null;
  }
}
