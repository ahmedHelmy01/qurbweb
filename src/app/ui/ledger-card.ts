import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../core/i18n/i18n.service';
import { LocaleKeys } from '../core/i18n/locale-keys';
import { timeAgo } from '../core/i18n/time-ago';
import { HistoryChip, HistoryRow, QHistoryCard } from './history-card';
import { LedgerPort } from './ledger';

/** How many past sessions the screen lists before the rest scrolls away. */
const RECENT = 6;

/**
 * The server's three totals plus the recent sessions — `ServerHifzSection`,
 * `ServerStudySection` and the sport history card are the same widget in Flutter,
 * so the child's progress screens and the parent's on-behalf logs render this one
 * component. `null` totals print a dash: nothing here is re-summed on the device.
 */
@Component({
  selector: 'q-ledger-card',
  imports: [QHistoryCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (port().loading()) {
      <div class="q-skeleton" aria-hidden="true"></div>
    }
    <q-history-card [chips]="chips()" [rows]="rows()" [emptyKey]="empty()" [titleKey]="recent()" />

    @if (streak(); as badge) {
      <p class="streak">{{ badge }}</p>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .q-skeleton {
        block-size: 96px;
      }
      .streak {
        margin: var(--q-space-3) 0 0;
        align-self: center;
        padding: 6px 16px;
        border-radius: var(--q-radius-pill);
        background: var(--q-primary-light);
        color: var(--q-primary);
        font-size: var(--q-size-sm);
        font-weight: 800;
        text-align: center;
      }
    `,
  ],
})
export class QLedgerCard {
  readonly port = input.required<LedgerPort>();
  private readonly i18n = inject(I18nService);

  protected readonly empty = computed(() => this.port().copy().empty);
  protected readonly recent = computed(() => this.port().copy().recent);

  protected readonly chips = computed<HistoryChip[]>(() => {
    const totals = this.port().totals();
    const copy = this.port().copy();
    return [copy.today, copy.week, copy.month].map((label, index) => ({
      label,
      value: this.cell([totals.today, totals.week, totals.month][index]),
    }));
  });

  protected readonly rows = computed<HistoryRow[]>(() => {
    const port = this.port();
    const fallback = this.i18n.t(port.copy().fallback);
    const review = this.i18n.t(LocaleKeys.childApp.hifzReview);
    return port
      .rows()
      .slice(0, RECENT)
      .map((row) => {
        const amount = port.amount(row.amount);
        return {
          id: row.id,
          emoji: row.emoji,
          title: row.title === '' ? fallback : row.title,
          meta: row.kind === 'review' ? `${amount} · ${review}` : amount,
          when: timeAgo(row.createdAt, this.i18n),
        };
      });
  });

  /** Only the badge the ledger really answers with. */
  protected streak(): string {
    const days = this.port().totals().streak;
    return days === null ? '' : this.i18n.t(this.port().copy().streak, { days });
  }

  private cell(value: number | null): string | null {
    return value === null ? null : this.port().amount(value);
  }
}
