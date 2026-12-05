import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { ApiResult } from '../../../core/network/api-result';
import { WalletStoreBase } from '../../shared/wallet/wallet-store.base';
import { WalletReport, WalletSnapshot } from '../../shared/wallet/wallet.parsers';
import { ChildRepository } from './child.repository';

/**
 * `child_allowance_screen.dart` + `child_services_provider.dart`: everything on
 * the page comes from `GET /child/wallet`, the month from
 * `GET /child/wallet/report`, and the only write the child has is
 * `POST /child/wallet/spend`. The shared base holds the state; this subclass is
 * the three endpoint bindings and the child's own strings.
 */
@Injectable({ providedIn: 'root' })
export class AllowanceStore extends WalletStoreBase {
  private readonly repository = inject(ChildRepository);

  protected readonly keys = {
    load: LocaleKeys.childApp.errWalletLoad,
    report: LocaleKeys.childApp.errAllowanceReport,
  };

  protected read(): Promise<ApiResult<WalletSnapshot>> {
    return this.repository.wallet();
  }

  protected downloadReport(month: string): Promise<ApiResult<WalletReport>> {
    return this.repository.walletReport(month);
  }

  /** `POST /child/wallet/spend` with `{ amount, note }`, then the server's wallet. */
  async spend(amount: number, note: string): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.notice.set(null);
    const body: Record<string, unknown> = { amount, ...(note === '' ? {} : { note }) };
    return this.commit(
      await this.repository.logSpend(body),
      LocaleKeys.childApp.allowanceSpendOk,
      amount,
      LocaleKeys.childApp.errSpendLog,
    );
  }
}
