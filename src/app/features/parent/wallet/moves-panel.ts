import { ChangeDetectionStrategy, Component, computed, inject, viewChildren } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { MoneyEntry, QMoneyPanel } from '../../shared/wallet/money-panel';
import { ParentWalletStore } from './data/wallet.store';

/**
 * The two `WalletAmountSheet`s of `wallet_screen.dart` — charge and spend — as
 * one unit, because they share the sheet, the busy flag and the way a refused
 * POST is handed back to the open form. `parent_children.spend` is the label the
 * Flutter screen wears on the second button.
 */
@Component({
  selector: 'q-wallet-moves',
  imports: [QMoneyPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="moves">
      <q-money-panel
        [heading]="chargeHeading()"
        [trigger]="chargeTrigger()"
        [confirm]="chargeConfirm"
        [busy]="wallet.busy()"
        (saved)="charge($event)"
      />
      <q-money-panel
        [heading]="spendHeading()"
        [trigger]="spendTrigger()"
        [busy]="wallet.busy()"
        (saved)="spend($event)"
      />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .moves {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: var(--q-space-3);
      }
    `,
  ],
})
export class QWalletMoves {
  protected readonly chargeConfirm = LocaleKeys.parentWallet.chargeBtn;

  private readonly wallet = inject(ParentWalletStore);
  private readonly i18n = inject(I18nService);

  /** Template order decides which sheet answers which button: charge, then spend. */
  private readonly panels = viewChildren(QMoneyPanel);

  protected readonly chargeHeading = computed(() =>
    this.i18n.t(LocaleKeys.parentWallet.chargeTitle),
  );
  protected readonly chargeTrigger = computed(() => this.i18n.t(LocaleKeys.parentWallet.chargeBtn));
  protected readonly spendHeading = computed(() => this.i18n.t(LocaleKeys.parentWallet.spendTitle));
  protected readonly spendTrigger = computed(() => this.i18n.t(LocaleKeys.parentChildren.spend));

  protected async charge(entry: MoneyEntry): Promise<void> {
    await this.write(
      () => this.wallet.charge(entry.amount, entry.note, this.key()),
      this.panels()[0],
    );
  }

  protected async spend(entry: MoneyEntry): Promise<void> {
    await this.write(() => this.wallet.spendOn(entry.amount, entry.note), this.panels()[1]);
  }

  private async write(
    request: () => Promise<boolean>,
    panel: QMoneyPanel | undefined,
  ): Promise<void> {
    if (this.wallet.busy()) return;
    if (await request()) panel?.clear();
    else panel?.fail(this.wallet.error() ?? '');
  }

  /** One key per attempt, so a retry of the same sheet never double-charges. */
  private key(): string {
    return globalThis.crypto?.randomUUID?.() ?? `web-${Date.now().toString(36)}`;
  }
}
