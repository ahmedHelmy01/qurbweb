import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslatePipe } from '../i18n/translate.pipe';
import { MockFallbackStore } from './mock-fallback.store';

/**
 * Sits at the bottom of every route and appears the first time a missing
 * backend service is simulated. It names the service, so a local answer can
 * never be read as real data.
 */
@Component({
  selector: 'q-mock-fallback-banner',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (services(); as list) {
      <div class="banner" role="status" aria-live="polite">
        <span class="dot" aria-hidden="true"></span>
        <span class="lines">
          <strong>{{ 'mock_fallback.title' | q }}</strong>
          <span>{{ 'mock_fallback.body' | q: { services: list } }}</span>
        </span>
      </div>
    }
  `,
  styles: [
    `
      .banner {
        position: fixed;
        inset-block-end: 16px;
        inset-inline-start: 16px;
        inset-inline-end: 16px;
        z-index: 9998;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 10px 14px;
        border: 1px solid color-mix(in srgb, var(--q-warning, #e8a33d) 70%, transparent);
        border-radius: 12px;
        background: color-mix(in srgb, #1b2430 94%, transparent);
        color: #f5f7fa;
        box-shadow: 0 8px 22px rgb(0 0 0 / 0.25);
      }
      .dot {
        inline-size: 9px;
        block-size: 9px;
        margin-block-start: 5px;
        border-radius: 50%;
        background: var(--q-warning, #e8a33d);
        flex: none;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        font-size: 13px;
        font-weight: 900;
      }
      .lines span {
        font-size: 12px;
        opacity: 0.85;
      }
      @media (min-width: 900px) {
        .banner {
          inset-inline-end: auto;
          max-inline-size: 560px;
        }
      }
    `,
  ],
})
export class QMockFallbackBanner {
  private readonly store = inject(MockFallbackStore);

  protected readonly services = computed(() => this.store.used().join(' · '));
}
