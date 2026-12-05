import { ChangeDetectionStrategy, Component, EventEmitter, Output, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { timeAgo } from '../../../core/i18n/time-ago';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { Coordinate } from '../data/parent.models';

/**
 * The live card of `parent_location.now_section`: where the child is right now,
 * how stale that fix is, and the «اطمّن» request that asks the device for a
 * fresh one.
 */
@Component({
  selector: 'q-live-card',
  imports: [TranslatePipe, QButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-card">
      <header class="head">
        <h3>{{ LocaleKeys.parentLocation.childNow | q: { name: childName() } }}</h3>
        @if (coordinate()?.isOnline) {
          <span class="dot" aria-hidden="true"></span>
        }
      </header>

      @if (coordinate(); as spot) {
        @if (spot.address) {
          <p class="place">{{ spot.address }}</p>
        }
        <p class="q-muted">
          {{ LocaleKeys.parentLocation.coordsLabel | q }}: {{ spot.lat }}, {{ spot.lng }}
        </p>
        <p class="q-hint">
          {{ LocaleKeys.parentLocation.updatedAt | q: { time: when(spot.at) } }}
        </p>
      } @else {
        <p class="q-muted">{{ LocaleKeys.parentLocation.noLocation | q }}</p>
      }

      @if (status(); as note) {
        <p
          class="q-banner"
          [class.q-banner--success]="kind() === 'success'"
          [class.q-banner--error]="kind() === 'error'"
        >
          {{ note }}
        </p>
      }

      <q-button variant="gradient" [loading]="busy()" (pressed)="reassure.emit()">
        {{ LocaleKeys.parentLocation.reassureBtn | q }}
      </q-button>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--q-space-2);
        margin-block-end: var(--q-space-3);
      }
      .head h3 {
        margin: 0;
        font-size: var(--q-size-lg);
        font-weight: 900;
      }
      .dot {
        inline-size: 10px;
        block-size: 10px;
        border-radius: 50%;
        background: var(--q-success);
        box-shadow: 0 0 0 4px color-mix(in srgb, var(--q-success) 18%, transparent);
        flex: none;
      }
      .place {
        font-size: var(--q-size-md);
        font-weight: 800;
        margin-block-end: 4px;
      }
      p {
        margin-block: 4px;
      }
      .q-banner {
        margin-block: var(--q-space-3);
        border: none;
        border-inline-start: 4px solid currentColor;
      }
      q-button {
        margin-block-start: var(--q-space-3);
      }
    `,
  ],
})
export class QLiveCard {
  private readonly i18n = inject(I18nService);

  protected readonly LocaleKeys = LocaleKeys;

  readonly childName = input('');
  readonly coordinate = input<Coordinate | null>(null);
  readonly status = input<string | null>(null);
  readonly kind = input<'info' | 'success' | 'error'>('info');
  readonly busy = input(false);

  protected readonly when = (iso: string | null): string => timeAgo(iso, this.i18n);

  @Output() readonly reassure = new EventEmitter<void>();
}
