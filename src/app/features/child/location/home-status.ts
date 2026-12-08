import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/**
 * `ChildHomeStatusCard`: tells the child whether the fix they just sent
 * landed at home (using the server's `is_home` / `place_name`, or `home_radius_m`
 * from `app-config`), and how far from it when it did not.
 */
@Component({
  selector: 'q-child-home-status',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card status" [class.status--away]="!atHome()">
      <span class="badge" aria-hidden="true">{{ atHome() ? '🏠' : '📍' }}</span>
      <div class="lines">
        <strong>
          {{
            placeName() ||
              ((atHome() ? LocaleKeys.childApp.locAtHome : LocaleKeys.childApp.locNotHome) | q)
          }}
        </strong>
        <span class="q-muted">
          @if (atHome()) {
            {{ LocaleKeys.childApp.locNearHome | q: { meters: radiusMeters() } }}
          } @else {
            {{ LocaleKeys.childApp.locAwayHome | q: { distance: label() } }}
          }
        </span>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .status {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        padding: var(--q-space-4);
        border: 1px solid color-mix(in srgb, var(--q-success) 35%, transparent);
        background: color-mix(in srgb, var(--q-success) 8%, transparent);
      }
      .status--away {
        border-color: color-mix(in srgb, var(--q-accent) 35%, transparent);
        background: color-mix(in srgb, var(--q-accent) 8%, transparent);
      }
      .badge {
        flex: none;
        display: grid;
        place-items: center;
        inline-size: 44px;
        block-size: 44px;
        border-radius: var(--q-radius-sm);
        background: color-mix(in srgb, var(--q-success) 15%, transparent);
        font-size: 22px;
      }
      .status--away .badge {
        background: color-mix(in srgb, var(--q-accent) 15%, transparent);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        color: var(--q-success);
        font-size: var(--q-size-md);
        font-weight: 900;
      }
      .status--away .lines strong {
        color: var(--q-accent);
      }
      .lines span {
        font-size: var(--q-size-sm);
      }
    `,
  ],
})
export class QChildHomeStatus {
  protected readonly LocaleKeys = LocaleKeys;
  private readonly i18n = inject(I18nService);

  readonly distance = input<number | null>(null);
  readonly radiusMeters = input(150);
  readonly serverIsHome = input<boolean | null>(null);
  readonly placeName = input<string | null>(null);

  protected readonly atHome = computed(() => {
    const server = this.serverIsHome();
    if (server !== null) return server;
    return this.distance() !== null && this.distance()! <= this.radiusMeters();
  });

  /** Below a kilometre the copy counts meters, above it counts kilometres. */
  protected readonly label = computed(() => {
    const meters = this.distance();
    if (meters === null) return '';
    return meters < 1000
      ? this.i18n.t(LocaleKeys.childApp.locDistanceMeters, { meters: `${Math.round(meters)}` })
      : this.i18n.t(LocaleKeys.childApp.locDistanceKm, { km: (meters / 1000).toFixed(1) });
  });
}
