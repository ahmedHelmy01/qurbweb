import { Json, asList, isRecord, num, opt, pick, root, str } from '../../../core/network/json';

/**
 * `wallet_models.dart` parity, shared by both flavors: the parent reads
 * `children/{id}/wallet`, the child reads `child/wallet` and the server answers
 * with the same shape, so there is one parser rather than one per feature.
 */

/** One movement. `occurredAt` is the raw server stamp; a row without one is dropped. */
export interface WalletTransaction {
  readonly id: string;
  readonly type: string;
  readonly amount: number;
  /** Money leaving the wallet — `direction` wins, `type` is the fallback. */
  readonly isOut: boolean;
  readonly balanceAfter: number | null;
  readonly note: string;
  readonly category: string | null;
  readonly recordedBy: string | null;
  readonly occurredAt: string;
}

/** Live wallet snapshot; a nullable setting means the server has no opinion. */
export interface WalletSnapshot {
  readonly balance: number;
  readonly currency: string;
  readonly lowBalanceThreshold: number | null;
  readonly monthlyAllowance: number | null;
  readonly allowNegative: boolean;
  readonly transactions: WalletTransaction[];
}

/** A month as the server totalled it — never re-summed on the device. */
export interface WalletReport {
  readonly month: string;
  readonly spent: number;
  readonly toppedUp: number;
  readonly endingBalance: number;
  readonly transactions: WalletTransaction[];
}

const SPEND_TYPES = ['spend', 'debit', 'expense', 'withdrawal'];

/** `WalletTransaction.isOut`: the recorded direction beats the type word. */
export const transactionIsOut = (type: string, direction: string): boolean => {
  const dir = direction.toLowerCase();
  if (dir === 'out' || dir === 'in') return dir === 'out';
  return SPEND_TYPES.includes(type.toLowerCase());
};

/** `WalletTransaction.label` — the note, else the category, else who moved it. */
export const transactionLabel = (
  row: WalletTransaction,
  spendWord: string,
  topupWord: string,
): string => (row.note !== '' ? row.note : (row.category ?? (row.isOut ? spendWord : topupWord)));

const WHEN_KEYS = ['occurred_at', 'date', 'created_at', 'at', 'time'];
const AMOUNT_KEYS = ['amount', 'value', 'total'];

/** `WalletTransaction.tryParse`: no amount or no date means the row is not renderable. */
function transaction(raw: Json): WalletTransaction | null {
  const amount = pick(raw, AMOUNT_KEYS);
  const when = pick(raw, WHEN_KEYS);
  if (amount === undefined || when === undefined) return null;
  const stamp = str(when, '');
  if (Number.isNaN(Date.parse(stamp))) return null;
  const type = str(pick(raw, ['type', 'kind']));
  const direction = str(raw['direction']);
  return {
    id: str(pick(raw, ['id', 'transaction_id']), ''),
    type,
    amount: Math.abs(num(amount)),
    isOut: transactionIsOut(type, direction),
    balanceAfter: raw['balance_after'] === undefined ? null : num(raw['balance_after']),
    note: str(pick(raw, ['note', 'description', 'label'])),
    category: opt(raw['category']),
    recordedBy: opt(raw['recorded_by']),
    occurredAt: stamp,
  };
}

/** Newest first, the way the Dart list sorts before the widget ever sees it. */
function transactions(value: unknown): WalletTransaction[] {
  const rows: WalletTransaction[] = [];
  for (const raw of asList(value)) {
    const row = transaction(raw);
    if (row) rows.push(row);
  }
  return rows.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}

/** Steps into `data` then `wallet` / `report`; a missing wrapper is not an error. */
const step = (map: Json, key: string): Json => (isRecord(map[key]) ? map[key] : map);

const maybeNum = (value: unknown): number | null =>
  value === undefined || value === null ? null : num(value);

export function parseWallet(payload: unknown): WalletSnapshot {
  const wallet = step(root(payload), 'wallet');
  return {
    balance: num(pick(wallet, ['balance', 'current_balance'])),
    currency: str(wallet['currency'], 'EGP'),
    lowBalanceThreshold: maybeNum(pick(wallet, ['low_balance_threshold', 'low_threshold'])),
    monthlyAllowance: maybeNum(wallet['monthly_allowance']),
    allowNegative: wallet['allow_negative'] === true,
    transactions: transactions(wallet['recent_transactions']),
  };
}

export function parseWalletReport(payload: unknown): WalletReport {
  const report = step(root(payload), 'report');
  return {
    month: str(report['month']),
    spent: num(pick(report, ['spent', 'total_spent', 'month_spent', 'spent_this_month'])),
    toppedUp: num(
      pick(report, ['topped_up', 'total_charged', 'month_charged', 'charged_this_month']),
    ),
    endingBalance: num(
      pick(report, ['ending_balance', 'closing_balance', 'balance', 'ending_balance_amount']),
    ),
    transactions: transactions(
      pick(report, ['transactions', 'recent_transactions', 'items', 'records']) ?? report['data'],
    ),
  };
}

/** `WalletSnapshot.isLow` — the server rule when it sends one, else 100. */
export const isLowBalance = (snapshot: WalletSnapshot): boolean =>
  snapshot.balance <= (snapshot.lowBalanceThreshold ?? 100);
