import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/** One server-derived figure under the balance: label plus an already-formatted value. */
export interface WalletStat {
  readonly label: LocaleKey;
  readonly value: string | null;
}

/**
 * `AllowanceBalanceHero` + the two `AllowanceStatBox`es, shared by the child's
 * allowance page and the parent's wallet tab so neither flavor keeps its own
 * copy of the money card. The balance is the server's; `null` renders a dash.
 */
@Component({
  selector: 'q-wallet-hero',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <span class="key">{{ caption() | q }}</span>
      <strong>{{ balance() }}</strong>
      @if (note(); as text) {
        <p class="note">{{ text }}</p>
      } @else {
        <p class="note">
          {{
            (low()
              ? LocaleKeys.childApp.allowanceLowBalance
              : LocaleKeys.childApp.allowanceSpendSmart
            ) | q
          }}
        </p>
      }
    </section>

    @if (stats().length > 0) {
      <div class="stats">
        @for (stat of stats(); track stat.label) {
          <div class="stat">
            <span>{{ stat.label | q }}</span>
            <strong>{{ stat.value ?? '—' }}</strong>
          </div>
        }
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .hero {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: var(--q-space-5);
        border-radius: var(--q-radius);
        background: var(--q-gradient-brand);
        box-shadow: 0 6px 16px color-mix(in srgb, var(--q-primary) 25%, transparent);
      }
      .key {
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: color-mix(in srgb, var(--q-text-on-primary) 85%, transparent);
      }
      .hero strong {
        font-size: var(--q-size-2xl);
        font-weight: 900;
        color: var(--q-text-on-primary);
      }
      .note {
        margin: 0;
        font-size: var(--q-size-xs);
        color: color-mix(in srgb, var(--q-text-on-primary) 90%, transparent);
      }
      .stats {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: var(--q-space-3);
        margin-block-start: var(--q-space-3);
      }
      .stat {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: var(--q-space-3);
        border-radius: var(--q-radius-sm);
        background: var(--q-surface);
        box-shadow: var(--q-shadow-card);
      }
      .stat span {
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-text-secondary);
      }
      .stat strong {
        font-size: var(--q-size-md);
        font-weight: 900;
        color: var(--q-primary);
      }
    `,
  ],
})
export class QWalletHero {
  readonly balance = input.required<string>();
  /** The line above the figure — the two flavors word the balance differently. */
  readonly caption = input<LocaleKey>(LocaleKeys.childApp.allowanceCurrentBalance);
  readonly low = input(false);
  /** A caller-supplied line under the figure; wins over the low-balance hint. */
  readonly note = input<string | null>(null);
  readonly stats = input<readonly WalletStat[]>([]);

  protected readonly LocaleKeys = LocaleKeys;
}
