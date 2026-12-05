import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { formatMoney } from '../../../core/i18n/format';
import { timeAgo } from '../../../core/i18n/time-ago';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { SessionStore } from '../../../core/session/session-store';
import { QButton } from '../../../ui/button';
import { HistoryChip, HistoryRow, QHistoryCard } from '../../../ui/history-card';
import { QPageHeader } from '../../../ui/page-header';
import { AllowanceStore } from '../data/allowance.store';
import { ChildChecklistStore } from '../data/checklist.store';
import { MoneyEntry, QMoneyPanel } from '../../shared/wallet/money-panel';
import { QWalletReportSheet } from '../../shared/wallet/report-sheet';
import { QWalletHero, WalletStat } from '../../shared/wallet/wallet-hero';

/**
 * `child_allowance_screen.dart` (مصروفي): the balance hero, today's spend and
 * this month's top-up — all read off `GET /child/wallet` — plus the child's own
 * spend sheet and the month report from `GET /child/wallet/report`. Nothing here
 * mirrors the wallet locally: a figure the server did not send prints a dash.
 */
@Component({
  selector: 'q-allowance-screen',
  imports: [
    QButton,
    QHistoryCard,
    QMoneyPanel,
    QPageHeader,
    QWalletHero,
    QWalletReportSheet,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-page-header [title]="title()" />

    <div class="q-stack q-page">
      @if (store.loading()) {
        <div class="q-skeleton" aria-hidden="true"></div>
      }

      @if (store.error(); as text) {
        <p class="q-banner q-banner--error" role="alert">{{ text }}</p>
        <q-button variant="outline" (pressed)="retry()">{{ LocaleKeys.common.retry | q }}</q-button>
      }

      @if (store.notice(); as text) {
        <p class="q-banner q-banner--success" role="status">{{ text }}</p>
      }

      <q-wallet-hero [balance]="balance()" [low]="store.low()" [stats]="stats()" />

      <q-money-panel
        [heading]="sheetHeading()"
        [trigger]="LocaleKeys.childApp.allowanceLogSpend | q"
        [busy]="store.busy()"
        (saved)="spend($event)"
      />

      <q-history-card
        [chips]="noChips"
        [rows]="rows()"
        [emptyKey]="emptyKey"
        [titleKey]="recentKey"
      />

      <q-wallet-report-sheet [store]="allowance" [triggerKey]="reportKey" [name]="name()" />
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
export default class AllowanceScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly emptyKey = LocaleKeys.childApp.allowanceEmpty;
  protected readonly recentKey = LocaleKeys.childApp.allowanceRecentTitle;
  protected readonly reportKey = LocaleKeys.childApp.allowanceMonthReport;
  protected readonly noChips: readonly HistoryChip[] = [];

  private readonly store = inject(AllowanceStore);
  /** The report sheet reads the same store, so it gets it as-is. */
  protected readonly allowance = this.store;
  private readonly identity = inject(ChildChecklistStore);
  private readonly session = inject(SessionStore);
  private readonly i18n = inject(I18nService);
  private readonly sheet = viewChild(QMoneyPanel);

  /** The today screen already holds the profile; a deep link falls back to login. */
  protected readonly name = computed(
    () => this.identity.profile()?.name ?? this.session.session()?.name ?? '',
  );

  protected readonly title = computed(() =>
    this.name() === ''
      ? this.i18n.t(LocaleKeys.childApp.allowanceTitle)
      : this.i18n.t(LocaleKeys.childApp.allowanceTitleNamed, { name: this.name() }),
  );

  protected readonly sheetHeading = computed(() =>
    this.name() === ''
      ? this.i18n.t(LocaleKeys.parentWallet.spendTitle)
      : this.i18n.t(LocaleKeys.parentWallet.spendDialogTitle, { name: this.name() }),
  );

  protected readonly balance = computed(() => {
    const wallet = this.store.wallet();
    return wallet === null ? '—' : formatMoney(this.i18n, wallet.balance);
  });

  protected readonly stats = computed<WalletStat[]>(() => [
    { label: LocaleKeys.childApp.allowanceSpentToday, value: this.money(this.store.spentToday()) },
    {
      label: LocaleKeys.childApp.allowanceMonthTopup,
      value: this.money(this.store.toppedUpThisMonth()),
    },
  ]);

  protected readonly rows = computed<HistoryRow[]>(() =>
    this.store.recent().map((row) => ({
      id: row.id,
      emoji: row.isOut ? '−' : '+',
      title: this.store.labelFor(row),
      meta: `${row.isOut ? '−' : '+'}${formatMoney(this.i18n, row.amount)}`,
      when: timeAgo(row.occurredAt, this.i18n),
    })),
  );

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected async retry(): Promise<void> {
    await this.store.load();
  }

  /** `POST /child/wallet/spend`, then the sheet closes and the wallet re-reads. */
  protected async spend(entry: MoneyEntry): Promise<void> {
    const done = await this.store.spend(entry.amount, entry.note);
    if (!done) {
      this.sheet()?.fail(this.store.error() ?? '');
      return;
    }
    this.sheet()?.clear();
    await this.store.load();
  }

  private money(value: number | null): string | null {
    return value === null ? null : formatMoney(this.i18n, value);
  }
}
