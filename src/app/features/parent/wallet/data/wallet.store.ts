import { Injectable, inject } from '@angular/core';
import { LocaleKey, LocaleKeys } from '../../../../core/i18n/locale-keys';
import { ApiResult } from '../../../../core/network/api-result';
import { monthKey } from '../../../shared/wallet/month';
import { WalletSnapshot } from '../../../shared/wallet/wallet.parsers';
import { WalletStoreBase } from '../../../shared/wallet/wallet-store.base';
import { ParentWalletRepository, WalletSettings } from './wallet.repository';

/**
 * `wallet_provider.dart` for the parent: the same snapshot, month reports and
 * derived figures as the child's allowance page, but pointed at
 * `children/{childId}/wallet*`. The picked child is held here so switching tabs
 * never re-reads a previous child's money.
 */
@Injectable({ providedIn: 'root' })
export class ParentWalletStore extends WalletStoreBase {
  private readonly repository = inject(ParentWalletRepository);

  private childId = '';

  protected readonly keys = {
    load: LocaleKeys.parentWallet.fetchWalletError,
    report: LocaleKeys.parentWallet.fetchReportError,
  };

  protected read() {
    return this.repository.read(this.childId);
  }

  protected downloadReport(month: string) {
    return this.repository.report(this.childId, month);
  }

  /** `WalletBalanceCard` is pinned to the running month, whatever the sheet reads. */
  readonly currentMonth = monthKey(new Date());

  /** A new child drops every figure the previous child answered with. */
  async use(childId: string): Promise<void> {
    if (this.childId !== childId) {
      this.childId = childId;
      this.wallet.set(null);
      this.sheets.set({});
      this.error.set(null);
      this.reportError.set(null);
      this.notice.set(null);
    }
    await this.load();
    await this.loadReport(this.currentMonth);
  }

  /** `POST .../wallet/topup` — one idempotency key per attempt, never replayed. */
  async charge(amount: number, note: string, key: string): Promise<boolean> {
    return this.move(
      this.repository.charge(this.childId, amount, note, key),
      LocaleKeys.parentWallet.chargedOk,
      LocaleKeys.parentWallet.chargeWalletError,
      amount,
    );
  }

  /** `POST .../wallet/spend` — the parent spends from the child's wallet. */
  async spendOn(amount: number, note: string): Promise<boolean> {
    return this.move(
      this.repository.spend(this.childId, amount, note),
      LocaleKeys.parentWallet.spendOk,
      LocaleKeys.childApp.errSpendLog,
      amount,
    );
  }

  async adjust(amount: number, direction: 'in' | 'out', key: string): Promise<boolean> {
    return this.move(
      this.repository.adjust(this.childId, amount, direction, key),
      LocaleKeys.parentWallet.adjustedOk,
      LocaleKeys.parentWallet.adjustWalletError,
      amount,
    );
  }

  /** A saved setting changes the low-balance rule, so the wallet is re-read after it. */
  async saveSettings(values: WalletSettings): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.notice.set(null);
    const result = await this.repository.updateSettings(this.childId, values);
    this.busy.set(false);
    if (!result.ok) {
      this.error.set(this.message(result.error.message, LocaleKeys.parentWallet.settingsError));
      return false;
    }
    await this.load();
    this.notice.set(this.i18n.t(LocaleKeys.parentWallet.settingsSaved));
    return true;
  }

  private async move(
    request: Promise<ApiResult<WalletSnapshot>>,
    success: LocaleKey,
    failure: LocaleKey,
    amount: number,
  ): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.notice.set(null);
    return this.commit(await request, success, amount, failure);
  }
}
