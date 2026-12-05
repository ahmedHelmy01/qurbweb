import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { formatMoney } from '../../../core/i18n/format';
import { QButton } from '../../../ui/button';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { monthLabel, recentMonths } from './month';
import { WalletReport, WalletTransaction } from './wallet.parsers';
import { WalletStoreBase } from './wallet-store.base';
import { QWalletReport, WalletRow } from './wallet-report';

/**
 * The month-report unit both flavors open from their wallet page: a button that
 * expands into `ServerAllowanceReportSheet` and re-reads that sheet's endpoint
 * every time the month strip moves. Which store — and therefore which endpoint —
 * is asked comes in as an input, so the child's allowance page and the parent's
 * wallet tab share one implementation instead of two near-copies.
 */
@Component({
  selector: 'q-wallet-report-sheet',
  imports: [QButton, QWalletReport, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!open()) {
      <q-button variant="outline" (pressed)="show()">{{ triggerKey() | q }}</q-button>
    } @else {
      <q-wallet-report
        [heading]="heading()"
        [spentText]="spentText()"
        [toppedUpText]="toppedUpText()"
        [balanceText]="balanceText()"
        [rows]="rows()"
        [month]="store().month()"
        [months]="months()"
        [labels]="labels()"
        [loading]="store().reportLoading()"
        [error]="store().reportError()"
        (monthPicked)="pick($event)"
      />
    }
  `,
})
export class QWalletReportSheet {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly i18n = inject(I18nService);

  readonly store = input.required<WalletStoreBase>();
  /** `child_app.allowance_month_report` for the child, `parent_wallet.month_report_btn` for the parent. */
  readonly triggerKey = input.required<LocaleKey>();
  readonly name = input('');
  readonly emoji = input('🧒');

  protected readonly open = signal(false);

  protected readonly months = computed(() => recentMonths(new Date()));

  protected readonly labels = computed<Record<string, string>>(() =>
    Object.fromEntries(this.months().map((key) => [key, monthLabel(key, this.i18n.lang())])),
  );

  protected readonly heading = computed(() =>
    this.i18n.t(
      this.name() === ''
        ? LocaleKeys.childShared.reportTitle
        : LocaleKeys.childShared.reportTitleWithName,
      {
        emoji: this.emoji(),
        month: monthLabel(this.store().month(), this.i18n.lang()),
        name: this.name(),
      },
    ),
  );

  protected readonly rows = computed<WalletRow[]>(() =>
    (this.store().report()?.transactions ?? []).map((row) => ({
      id: row.id,
      title: this.store().labelFor(row),
      subtitle: this.subtitle(row),
      amount: `${row.isOut ? '−' : '+'}${formatMoney(this.i18n, row.amount)}`,
      isOut: row.isOut,
    })),
  );

  protected async show(): Promise<void> {
    this.open.set(true);
    await this.store().loadReport();
  }

  protected async pick(month: string): Promise<void> {
    await this.store().loadReport(month);
  }

  /** `spent` / `topped_up` straight off the report the server totalled. */
  protected readonly spentText = computed(() => this.money((report) => report.spent));

  protected readonly toppedUpText = computed(() => this.money((report) => report.toppedUp));

  protected readonly balanceText = computed(() => {
    const wallet = this.store().wallet();
    return wallet === null ? '—' : formatMoney(this.i18n, wallet.balance);
  });

  private money(read: (report: WalletReport) => number): string {
    const report = this.store().report();
    return report === null ? '—' : formatMoney(this.i18n, read(report));
  }

  /** `AllowanceRecordRow` second line: the day, plus who logged it when the server says. */
  private subtitle(row: WalletTransaction): string {
    const day = new Intl.DateTimeFormat(this.i18n.lang(), { dateStyle: 'medium' }).format(
      new Date(row.occurredAt),
    );
    if (row.recordedBy === null) return day;
    const who =
      row.recordedBy === 'child'
        ? this.i18n.t(LocaleKeys.parentSessions.childLabel)
        : this.i18n.t(LocaleKeys.childShared.allowanceByParent);
    return `${day} · ${who}`;
  }
}
