import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../../core/i18n/locale-keys';
import { callApi } from '../../../../core/network/call-api';
import { root } from '../../../../core/network/json';
import { parseWallet, parseWalletReport } from '../../../shared/wallet/wallet.parsers';
import { ParentRemote } from '../../data/parent.remote';

type Body = Record<string, unknown>;

/**
 * `wallet_repository.dart` for the parent side of the wallet: every verb answers
 * `ApiResult`, the wallet-carrying writes parse the server's fresh snapshot back
 * into `WalletSnapshot`, and each fallback string is Flutter's own for that call.
 */
@Injectable({ providedIn: 'root' })
export class ParentWalletRepository {
  private readonly remote = inject(ParentRemote);

  read(childId: string) {
    return callApi(
      this.remote.wallet(childId),
      parseWallet,
      LocaleKeys.parentWallet.fetchWalletError,
    );
  }

  report(childId: string, month: string) {
    return callApi(
      this.remote.walletReport(childId, month),
      parseWalletReport,
      LocaleKeys.parentWallet.fetchReportError,
    );
  }

  /** `charge` is idempotent: the same key goes in the body and the header. */
  charge(childId: string, amount: number, note: string, key: string) {
    return callApi(
      this.remote.walletTopup(childId, movement(amount, note, key), key),
      parseWallet,
      LocaleKeys.parentWallet.chargeWalletError,
    );
  }

  spend(childId: string, amount: number, note: string) {
    return callApi(
      this.remote.walletSpend(childId, movement(amount, note, null)),
      parseWallet,
      LocaleKeys.childApp.errSpendLog,
    );
  }

  /** The real API takes `in` / `out`; the UI's add / subtract words are mapped here. */
  adjust(childId: string, amount: number, direction: 'in' | 'out', key: string) {
    return callApi(
      this.remote.walletAdjust(childId, movement(amount, '', key, direction), key),
      parseWallet,
      LocaleKeys.parentWallet.adjustWalletError,
    );
  }

  /** No settings GET exists — the values live inside the wallet payload itself. */
  updateSettings(childId: string, values: WalletSettings) {
    return callApi(
      this.remote.updateWalletSettings(childId, {
        monthly_allowance: values.monthlyAllowance,
        low_balance_threshold: values.lowThreshold,
        allow_negative: values.allowNegative,
      }),
      root,
      LocaleKeys.parentWallet.saveSettingsError,
    );
  }
}

export interface WalletSettings {
  readonly monthlyAllowance: number;
  readonly lowThreshold: number;
  readonly allowNegative: boolean;
}

/** The same three knobs as the wallet payload answers them — either number can be absent. */
export interface WalletSeed {
  readonly monthlyAllowance: number | null;
  readonly lowThreshold: number | null;
  readonly allowNegative: boolean;
}

const movement = (
  amount: number,
  note: string,
  key: string | null,
  direction?: 'in' | 'out',
): Body => ({
  amount,
  ...(direction ? { direction } : {}),
  ...(key ? { idempotency_key: key } : {}),
  ...(note === '' ? {} : { note }),
});
