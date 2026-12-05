import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../core/network/error-mapper';
import { ApiResult } from '../../../core/network/api-result';
import { monthKey } from './month';
import { WalletReport, WalletSnapshot, isLowBalance } from './wallet.parsers';

/** How many movements the page lists before the report takes over. */
const RECENT = 5;

/**
 * The wallet state both flavors share: the live snapshot, the month reports and
 * the figures read off the server's own rows. The parent and the child differ
 * only in which endpoint they call and which verbs they have, so those stay in
 * the subclass and nothing else is duplicated.
 *
 * Reports are kept per month because the parent's balance card is pinned to the
 * current month while its report sheet is free to read an older one.
 */
@Injectable()
export abstract class WalletStoreBase {
  protected readonly i18n = inject(I18nService);

  readonly wallet = signal<WalletSnapshot | null>(null);
  readonly loading = signal(false);
  readonly reportLoading = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly reportError = signal<string | null>(null);
  /** The snackbar line after a movement landed; cleared by the next write. */
  readonly notice = signal<string | null>(null);
  readonly month = signal(monthKey(new Date()));

  protected readonly sheets = signal<Record<string, WalletReport>>({});

  /** The picked month's report, or null while it has not been downloaded. */
  readonly report = computed(() => this.sheets()[this.month()] ?? null);

  /** Which Flutter string each call falls back on when the server said nothing. */
  protected abstract readonly keys: { readonly load: LocaleKey; readonly report: LocaleKey };

  protected abstract read(): Promise<ApiResult<WalletSnapshot>>;

  protected abstract downloadReport(month: string): Promise<ApiResult<WalletReport>>;

  readonly recent = computed(() => this.wallet()?.transactions.slice(0, RECENT) ?? []);

  readonly low = computed(() => {
    const snapshot = this.wallet();
    return snapshot !== null && isLowBalance(snapshot);
  });

  reportFor(month: string): WalletReport | null {
    return this.sheets()[month] ?? null;
  }

  /** `WalletSnapshot.spentOn(now)` — summed off the server's rows, never invented. */
  readonly spentToday = computed((): number | null => {
    const snapshot = this.wallet();
    if (!snapshot) return null;
    const today = new Date();
    return snapshot.transactions
      .filter((row) => row.isOut && sameDay(row.occurredAt, today))
      .reduce((sum, row) => sum + row.amount, 0);
  });

  /** `WalletSnapshot.chargedIn(now)` — the credits that landed in the current calendar month. */
  readonly toppedUpThisMonth = computed((): number | null => {
    const snapshot = this.wallet();
    if (!snapshot) return null;
    const month = monthKey(new Date());
    return snapshot.transactions
      .filter((row) => !row.isOut && row.occurredAt.startsWith(month))
      .reduce((sum, row) => sum + row.amount, 0);
  });

  async load(): Promise<void> {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    const result = await this.read();
    if (result.ok) this.wallet.set(result.data);
    else this.error.set(this.message(result.error.message, this.keys.load));
    this.loading.set(false);
  }

  /** The month strip re-reads its own report; an open report must not go stale. */
  async loadReport(month = this.month()): Promise<void> {
    this.month.set(month);
    await this.fetchReport(month);
  }

  private async fetchReport(month: string): Promise<void> {
    if (this.reportLoading()) return;
    this.reportLoading.set(true);
    this.reportError.set(null);
    const result = await this.downloadReport(month);
    if (result.ok) this.sheets.update((all) => ({ ...all, [month]: result.data }));
    else this.reportError.set(this.message(result.error.message, this.keys.report));
    this.reportLoading.set(false);
  }

  /** A movement POST: the server's fresh wallet wins, and every open report follows it. */
  protected async commit(
    result: ApiResult<WalletSnapshot>,
    success: LocaleKey,
    amount: number,
    failure: LocaleKey,
  ): Promise<boolean> {
    this.busy.set(false);
    if (!result.ok) {
      this.error.set(this.message(result.error.message, failure));
      return false;
    }
    this.wallet.set(result.data);
    this.notice.set(this.i18n.t(success, { amount: plain(amount) }));
    for (const month of Object.keys(this.sheets())) await this.fetchReport(month);
    return true;
  }

  /** `WalletTransaction.label`: the note, else the category, else who moved the money. */
  labelFor(row: WalletSnapshot['transactions'][number]): string {
    const fallback = row.isOut
      ? this.i18n.t(LocaleKeys.parentChildren.spend)
      : this.i18n.t(LocaleKeys.parentWallet.topupLabel);
    return row.note !== '' ? row.note : (row.category ?? fallback);
  }

  /** Server text first, the Flutter fallback string when the server said nothing. */
  protected message(serverText: string | null, fallback: LocaleKey): string {
    return resolveMessage(serverText || this.i18n.t(fallback), this.i18n);
  }
}

/** `formatMoney` keeps Latin digits; a whole amount never grows a decimal. */
export const plain = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

/** `WalletSnapshot._sameDay`, on the device's own calendar. */
const sameDay = (iso: string, other: Date): boolean => {
  const at = new Date(iso);
  return (
    at.getFullYear() === other.getFullYear() &&
    at.getMonth() === other.getMonth() &&
    at.getDate() === other.getDate()
  );
};
