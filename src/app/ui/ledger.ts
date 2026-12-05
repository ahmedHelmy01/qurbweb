import { LocaleKey } from '../core/i18n/locale-keys';

/**
 * The contract both ledger stores answer: the child writes its own hifz / study /
 * sport ledgers, the parent logs the same three on the child's behalf. Flutter
 * draws both with the same sheet and the same card, so the web shares one pair of
 * components over this interface instead of growing a second copy per flavor.
 */

/** The strings one ledger screen says — the ported copy from the Dart screens. */
export type LedgerCopy = {
  readonly title: LocaleKey;
  /** Asks for the amount: pages memorized, hours studied, minutes played. */
  readonly question: LocaleKey;
  /** Labels the option picker; hifz has no list, the child types a surah. */
  readonly picker: LocaleKey | null;
  readonly today: LocaleKey;
  readonly week: LocaleKey;
  readonly month: LocaleKey;
  readonly recent: LocaleKey;
  readonly empty: LocaleKey;
  readonly saved: LocaleKey;
  readonly saveBtn: LocaleKey;
  readonly nameHint: LocaleKey | null;
  /** The screen's own refusal string for a ledger with nothing picked. */
  readonly rejected: LocaleKey;
  readonly addTitle: LocaleKey | null;
  readonly added: LocaleKey | null;
  /** Row title when the server sent a log with no name. */
  readonly fallback: LocaleKey;
  readonly streak: LocaleKey;
};

export interface LedgerAmount {
  readonly value: number;
  readonly label: string;
}

/** A subject or sport type on offer. Extra fields on the real model are fine. */
export interface LedgerOption {
  /** The catalog id the live log endpoints validate; empty on a legacy row. */
  readonly id?: string;
  readonly name: string;
  readonly emoji: string | null;
}

/** One past session as the server answered it. */
export interface LedgerRow {
  readonly id: string;
  readonly title: string;
  readonly emoji: string;
  readonly amount: number;
  readonly kind: 'new' | 'review';
  readonly createdAt: string | null;
}

/** Totals the same response carries; `null` means the server did not answer. */
export interface LedgerTotals {
  readonly today: number | null;
  readonly week: number | null;
  readonly month: number | null;
  readonly streak: number | null;
}

/**
 * A ledger the screen can read and write. Reads are signal getters so the shared
 * components keep reacting to writes without owning any state themselves.
 */
export interface LedgerPort {
  copy(): LedgerCopy;
  loading(): boolean;
  busy(): boolean;
  error(): string | null;
  notice(): string | null;
  rows(): readonly LedgerRow[];
  options(): readonly LedgerOption[];
  totals(): LedgerTotals;
  amounts(): readonly LedgerAmount[];
  /** The chip the Dart sheet pre-selects: 1 page, 60 minutes, 30 minutes. */
  defaultAmount(): string;
  /** Counts shown with the locale's unit wording, never bare digits. */
  amount(value: number): string;
  rejectMessage(): string;
  /** `optionId` is the catalog id the record needs; name is only a fallback. */
  log(amount: number, name: string, optionId?: string): Promise<boolean>;
  addOption(name: string): Promise<boolean>;
}
