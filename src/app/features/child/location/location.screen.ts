import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QErrorBox } from '../../../ui/error-box';
import { QSectionTitle } from '../../../ui/section-title';
import { ChildLocationStore } from '../data/location.store';
import { QChildHomeStatus } from './home-status';
import { QChildRequestCard } from './request-card';
import { QChildShareCard } from './share-card';
import { QTrustNote } from '../today/trust-note';

/**
 * `child_location_screen.dart`: a parent waiting for an answer sits above
 * everything, then the share card, the at-home status, the family places and
 * the trust note. The child has no GET for its own crossings, so nothing here
 * is invented locally.
 */
@Component({
  selector: 'q-location-screen',
  imports: [
    TranslatePipe,
    QErrorBox,
    QSectionTitle,
    QChildRequestCard,
    QChildShareCard,
    QChildHomeStatus,
    QTrustNote,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      @for (request of store.requests(); track request.id) {
        <q-child-request-card
          [request]="request"
          [busy]="store.busyAnswer() === request.id"
          (answer)="store.answer(request.id)"
        />
      }

      <div class="head">
        <h1>{{ LocaleKeys.childApp.locTitle | q }}</h1>
        <p class="q-muted">{{ LocaleKeys.childApp.locSubtitle | q }}</p>
      </div>

      @if (store.error(); as message) {
        <q-error-box [text]="message" />
      }
      @if (store.cheer(); as note) {
        <p class="q-banner q-banner--success" role="status">{{ note }}</p>
      }

      <q-child-share-card
        [sharing]="store.busyShare()"
        [disabled]="store.rateLimited()"
        (share)="store.shareNow()"
      />

      @if (store.serverHome() !== null || store.distanceFromHome() !== null) {
        <q-child-home-status
          [distance]="store.distanceFromHome()"
          [radiusMeters]="store.homeRadiusM()"
          [serverIsHome]="store.serverHome()?.isHome ?? null"
          [placeName]="store.serverHome()?.placeName ?? null"
        />
      }

      <section class="q-stack">
        <q-section-title [title]="LocaleKeys.childApp.locPlacesTitle | q" />
        @if (!store.placesLoaded()) {
          <p class="q-hint">{{ LocaleKeys.childApp.locating | q }}</p>
        } @else if (store.places().length === 0) {
          <div class="q-card q-empty">
            <span class="q-empty__emoji" aria-hidden="true">🗺️</span>
            <span>{{ LocaleKeys.childApp.locPlacesEmpty | q }}</span>
          </div>
        } @else {
          <div class="list">
            @for (place of store.places(); track place.id) {
              <div class="q-card row">
                <span class="badge" aria-hidden="true">{{
                  place.emoji ?? (place.isHome ? '🏠' : '📍')
                }}</span>
                <span class="lines">
                  <strong>{{ place.label || (LocaleKeys.childApp.locPlaceDefault | q) }}</strong>
                  <span class="q-hint">{{ coords(place.lat, place.lng) }}</span>
                </span>
              </div>
            }
          </div>
        }
      </section>

      <q-trust-note />
    </main>
  `,
  styles: [
    `
      .head h1 {
        margin: 0;
        font-size: var(--q-size-2xl);
        font-weight: 900;
      }
      .head p {
        margin: 4px 0 0;
      }
      .list {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
      .row {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        padding-inline: var(--q-space-3);
        padding-block: var(--q-space-3);
      }
      .badge {
        flex: none;
        display: grid;
        place-items: center;
        inline-size: 40px;
        block-size: 40px;
        border-radius: var(--q-radius-sm);
        background: color-mix(in srgb, var(--q-success) 12%, transparent);
        font-size: 20px;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        font-size: var(--q-size-sm);
        font-weight: 700;
      }
    `,
  ],
})
export default class LocationScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly store = inject(ChildLocationStore);
  private readonly destroyRef = inject(DestroyRef);

  async ngOnInit(): Promise<void> {
    if (typeof window !== 'undefined') {
      const onFocus = () => void this.store.refreshRequests();
      const onVisible = () => {
        if (document.visibilityState === 'visible') void this.store.refreshRequests();
      };
      window.addEventListener('focus', onFocus);
      document.addEventListener('visibilitychange', onVisible);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('focus', onFocus);
        document.removeEventListener('visibilitychange', onVisible);
      });
    }
    await this.store.load(true);
  }

  /** The Flutter tile shows the raw fix, three decimals, or an em dash. */
  protected coords(lat: number | null, lng: number | null): string {
    return lat === null || lng === null ? '—' : `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
  }
}
