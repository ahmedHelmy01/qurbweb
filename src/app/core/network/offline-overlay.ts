import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LocaleKeys } from '../i18n/locale-keys';
import { TranslatePipe } from '../i18n/translate.pipe';
import { QIcon } from '../../ui/icon';
import { OnlineStatusService } from './online-status.service';

/**
 * The web twin of `NetworkListener`: one fixed banner on every route —
 * auth screens included — that slides in when the browser goes offline and
 * slides away the moment it comes back. It never blocks the page: queued
 * child logs keep the outbox screen usable offline, and everything else
 * already shows its own retry/error state.
 */
@Component({
  selector: 'q-offline-overlay',
  imports: [QIcon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!online()) {
      <div class="banner" role="status" aria-live="polite">
        <q-icon name="error" [size]="20" />
        <span class="lines">
          <strong>{{ LocaleKeys.offline.title | q }}</strong>
          <span>{{ LocaleKeys.offline.subtitle | q }}</span>
        </span>
      </div>
    }
  `,
  styles: [
    `
      .banner {
        position: fixed;
        inset-block-start: 12px;
        inset-inline: 16px;
        z-index: 9999;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 16px;
        border-radius: 14px;
        background: color-mix(in srgb, var(--q-warning, #e8a33d) 92%, transparent);
        color: #fff;
        box-shadow: 0 10px 24px rgb(0 0 0 / 0.22);
        animation: q-offline-in 0.35s ease-out;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        font-size: 14px;
        font-weight: 900;
      }
      .lines span {
        font-size: 12px;
        opacity: 0.85;
      }
      @keyframes q-offline-in {
        from {
          transform: translateY(-110%);
          opacity: 0;
        }
        to {
          transform: translateY(0);
          opacity: 1;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .banner {
          animation: none;
        }
      }
    `,
  ],
})
export class QOfflineOverlay {
  protected readonly LocaleKeys = LocaleKeys;
  private readonly status = inject(OnlineStatusService);
  protected readonly online = computed(() => this.status.online());
}
