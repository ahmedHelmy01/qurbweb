import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  viewChildren,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { formatMoney } from '../../../core/i18n/format';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QChildTabs } from '../../../ui/child-tabs';
import { QPageHeader } from '../../../ui/page-header';
import { ActiveChildStore } from '../data/active-child.store';
import { QWalletReportSheet } from '../../shared/wallet/report-sheet';
import { QWalletHero } from '../../shared/wallet/wallet-hero';
import { ParentWalletStore } from './data/wallet.store';
import { WalletSeed, WalletSettings } from './data/wallet.repository';
import { AdjustEntry, QWalletAdjustPanel } from './adjust-panel';
import { QWalletMoves } from './moves-panel';
import { QWalletSettingsPanel } from './settings-panel';

/**
 * `wallet_screen.dart`: the picked child's money, served by
 * `children/{id}/wallet*`. The amount sheets live in `q-wallet-moves`, the manual
 * correction keeps its own idempotency key, and the settings form is seeded from
 * the wallet payload because no GET exists for it. Every figure is the server's.
 */
@Component({
  selector: 'q-wallet-screen',
  imports: [
    QChildTabs,
    QPageHeader,
    QWalletAdjustPanel,
    QWalletHero,
    QWalletMoves,
    QWalletReportSheet,
    QWalletSettingsPanel,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-page-header [title]="title()" />

    <div class="q-stack q-page">
      <q-child-tabs [children]="children()" [activeId]="activeId()" (selected)="pick($event)" />

      @if (!activeId()) {
        <p class="q-muted">{{ LocaleKeys.parentLocation.selectChildFirst | q }}</p>
      } @else {
        @if (wallet.loading()) {
          <div class="q-skeleton" aria-hidden="true"></div>
        }

        @if (wallet.error(); as text) {
          <p class="q-banner q-banner--error" role="alert">{{ text }}</p>
        }
        @if (wallet.notice(); as text) {
          <p class="q-banner q-banner--success" role="status">{{ text }}</p>
        }

        <q-wallet-hero
          [balance]="balance()"
          [caption]="captionKey"
          [note]="heroNote()"
          [low]="wallet.low()"
        />

        <q-wallet-moves />

        <q-wallet-report-sheet
          [store]="wallet"
          [triggerKey]="reportKey"
          [name]="name()"
          [emoji]="emoji()"
        />

        <q-wallet-adjust [busy]="wallet.busy()" (applied)="adjust($event)" />

        <q-wallet-settings
          [childId]="activeId() ?? ''"
          [seed]="settings()"
          [busy]="wallet.busy()"
          (saved)="saveSettings($event)"
        />
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .q-skeleton {
        block-size: 120px;
      }
    `,
  ],
})
export default class WalletScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly captionKey = LocaleKeys.parentWallet.currentBalance;
  protected readonly reportKey = LocaleKeys.parentWallet.monthReportBtn;

  private readonly family = inject(ActiveChildStore);
  private readonly wallet = inject(ParentWalletStore);
  private readonly i18n = inject(I18nService);

  private readonly adjustCard = viewChildren(QWalletAdjustPanel);
  private readonly settingsCard = viewChildren(QWalletSettingsPanel);

  protected readonly children = this.family.children;
  protected readonly activeId = this.family.activeId;

  protected readonly name = computed(() => this.family.activeChild()?.name ?? '');
  protected readonly emoji = computed(() => this.family.activeChild()?.avatarEmoji ?? '');

  protected readonly title = computed(() =>
    this.name() === ''
      ? this.i18n.t(LocaleKeys.parentWallet.title)
      : this.i18n.t(LocaleKeys.parentWallet.titleWithName, { name: this.name() }),
  );

  protected readonly balance = computed(() => {
    const snapshot = this.wallet.wallet();
    return snapshot === null ? '—' : formatMoney(this.i18n, snapshot.balance);
  });

  /** `WalletBalanceCard`'s second line: this month's server totals, or its own text. */
  protected readonly heroNote = computed(() => {
    const report = this.wallet.reportFor(this.wallet.currentMonth);
    if (report !== null) {
      return this.i18n.t(LocaleKeys.parentWallet.monthTotals, {
        spent: formatMoney(this.i18n, report.spent),
        topped: formatMoney(this.i18n, report.toppedUp),
      });
    }
    return this.i18n.t(
      this.wallet.reportLoading()
        ? LocaleKeys.parentWallet.monthTotalsLoading
        : LocaleKeys.parentWallet.monthReportError,
    );
  });

  /** No settings endpoint exists, so the wallet payload is what seeds the form. */
  protected readonly settings = computed((): WalletSeed | null => {
    const snapshot = this.wallet.wallet();
    return snapshot === null
      ? null
      : {
          monthlyAllowance: snapshot.monthlyAllowance,
          lowThreshold: snapshot.lowBalanceThreshold,
          allowNegative: snapshot.allowNegative,
        };
  });

  async ngOnInit(): Promise<void> {
    await this.family.load();
    const id = this.activeId();
    if (id) await this.wallet.use(id);
  }

  async pick(id: string): Promise<void> {
    this.family.select(id);
    await this.wallet.use(id);
  }

  /** A landed adjustment empties the card and rotates its key; a refused one keeps both. */
  protected async adjust(entry: AdjustEntry): Promise<void> {
    const card = this.adjustCard()[0];
    if (this.wallet.busy()) return;
    if (await this.wallet.adjust(entry.amount, entry.direction, entry.key)) card?.clear();
    else card?.fail(this.wallet.error() ?? '');
  }

  protected async saveSettings(values: WalletSettings): Promise<void> {
    const card = this.settingsCard()[0];
    if (this.wallet.busy()) return;
    if (await this.wallet.saveSettings(values)) {
      card?.succeed(this.i18n.t(LocaleKeys.parentWallet.settingsSaved));
    } else {
      card?.fail(this.wallet.error() ?? '');
    }
  }
}
