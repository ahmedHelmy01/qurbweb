import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleKeys } from '../../../core/i18n/locale-keys';

/** One movement, already read off the server row and formatted by the caller. */
export interface WalletRow {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly amount: string;
  readonly isOut: boolean;
}

/**
 * `ServerAllowanceReportSheet` (header + month strip + record rows) as one card
 * for both flavors: the child reads `child/wallet/report`, the parent reads
 * `children/{id}/wallet/report`, and the totals shown here are the server's own
 * `spent` / `topped_up`, never re-summed on the device.
 */
@Component({
  selector: 'q-wallet-report',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card report">
      <p class="head">{{ heading() }}</p>

      <div class="totals">
        <div class="chip">
          <span>{{ LocaleKeys.childShared.reportSpentLabel | q }}</span>
          <strong>{{ spentText() }}</strong>
        </div>
        <div class="chip">
          <span>{{ LocaleKeys.childShared.reportToppedUpLabel | q }}</span>
          <strong>{{ toppedUpText() }}</strong>
        </div>
        <div class="chip">
          <span>{{ LocaleKeys.childShared.reportBalanceLabel | q }}</span>
          <strong>{{ balanceText() }}</strong>
        </div>
      </div>

      @if (months().length > 0) {
        <div class="months" role="group">
          @for (key of months(); track key) {
            <button
              type="button"
              class="month"
              [class.month--on]="key === month()"
              (click)="monthPicked.emit(key)"
            >
              {{ labels()[key] ?? key }}
            </button>
          }
        </div>
      }

      @if (loading()) {
        <div class="q-skeleton" aria-hidden="true"></div>
      } @else if (error(); as text) {
        <p class="q-banner q-banner--error" role="alert">{{ text }}</p>
      } @else if (rows().length === 0) {
        <p class="q-hint">{{ LocaleKeys.childShared.monthNoTransactions | q }}</p>
      } @else {
        <ul class="rows">
          @for (row of rows(); track row.id) {
            <li class="row">
              <span class="sign" [class.sign--out]="row.isOut" aria-hidden="true">
                {{ row.isOut ? '−' : '+' }}
              </span>
              <div class="lines">
                <strong>{{ row.title }}</strong>
                <span class="q-hint">{{ row.subtitle }}</span>
              </div>
              <span class="amount" [class.amount--out]="row.isOut">{{ row.amount }}</span>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .report {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .head {
        margin: 0;
        font-size: var(--q-size-md);
        font-weight: 900;
        color: var(--q-text);
      }
      .totals {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: var(--q-space-2);
      }
      .chip {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: var(--q-space-2);
        border-radius: var(--q-radius-sm);
        background: var(--q-primary-light);
      }
      .chip span {
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-text-secondary);
      }
      .chip strong {
        font-size: var(--q-size-sm);
        color: var(--q-primary);
      }
      .months {
        display: flex;
        flex-wrap: wrap;
        gap: var(--q-space-2);
      }
      .month {
        padding: 5px 12px;
        border-radius: var(--q-radius-pill);
        border: 1px solid var(--q-border);
        background: var(--q-surface);
        color: var(--q-text-secondary);
        font-size: var(--q-size-xs);
        font-weight: 700;
        cursor: pointer;
      }
      .month--on {
        border-color: var(--q-primary);
        background: var(--q-primary);
        color: var(--q-text-on-primary);
      }
      .rows {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .row {
        display: grid;
        grid-template-columns: 22px minmax(0, 1fr) auto;
        align-items: center;
        gap: var(--q-space-2);
        padding: var(--q-space-2);
        border: 1px solid var(--q-border);
        border-radius: var(--q-radius-sm);
      }
      .sign {
        display: grid;
        place-items: center;
        font-weight: 900;
        color: var(--q-success);
      }
      .sign--out {
        color: var(--q-error);
      }
      .lines {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .lines strong {
        font-size: var(--q-size-sm);
        color: var(--q-text);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .amount {
        font-size: var(--q-size-sm);
        font-weight: 900;
        color: var(--q-success);
        white-space: nowrap;
      }
      .amount--out {
        color: var(--q-error);
      }
      .q-skeleton {
        block-size: 64px;
      }
    `,
  ],
})
export class QWalletReport {
  protected readonly LocaleKeys = LocaleKeys;

  readonly heading = input.required<string>();
  readonly spentText = input.required<string>();
  readonly toppedUpText = input.required<string>();
  readonly balanceText = input.required<string>();
  readonly rows = input.required<readonly WalletRow[]>();
  readonly month = input('');
  /** `yyyy-MM` keys and their already-translated labels, keyed by the same string. */
  readonly months = input<readonly string[]>([]);
  readonly labels = input<Readonly<Record<string, string>>>({});
  readonly loading = input(false);
  readonly error = input<string | null>(null);

  @Output() readonly monthPicked = new EventEmitter<string>();
}
