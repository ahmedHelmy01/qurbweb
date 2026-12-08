import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/**
 * `ChildHeroShareCard` + `ChildShareNowButton`: the gradient card whose white
 * pill sends one fix to `POST /child/location`. The pill keeps beating
 * while idle and stops the moment a share is in the air or rate-limited (429).
 */
@Component({
  selector: 'q-child-share-card',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-hero card">
      <span class="pin" aria-hidden="true">📍</span>
      <h2>{{ LocaleKeys.childApp.locShareNowTitle | q }}</h2>
      <p class="sub">{{ LocaleKeys.childApp.locShareNowSubtitle | q }}</p>
      <button
        type="button"
        class="pill"
        [class.pill--busy]="sharing() || disabled()"
        [disabled]="sharing() || disabled()"
        (click)="share.emit()"
      >
        <span aria-hidden="true">{{ sharing() ? '⏳' : '📍' }}</span>
        <span>
          {{
            (sharing() ? LocaleKeys.childApp.locShareInProgress : LocaleKeys.childApp.locShareBtn)
              | q
          }}
        </span>
      </button>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .card {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--q-space-2);
        padding: var(--q-space-6) var(--q-space-5);
        text-align: center;
      }
      .pin {
        font-size: 46px;
        line-height: 1;
      }
      h2 {
        margin: 0;
        font-size: var(--q-size-xl);
        font-weight: 900;
      }
      .sub {
        margin: 0;
        font-size: var(--q-size-md);
        opacity: 0.9;
      }
      .pill {
        display: inline-flex;
        align-items: center;
        gap: var(--q-space-2);
        margin-block-start: var(--q-space-4);
        padding: 14px 38px;
        border: none;
        border-radius: var(--q-radius-pill);
        background: var(--q-surface);
        color: var(--q-primary);
        font-size: var(--q-size-md);
        font-weight: 900;
        cursor: pointer;
        box-shadow: var(--q-shadow-card);
        animation: q-share-beat 1.2s ease-in-out infinite;
      }
      .pill--busy,
      .pill:disabled {
        animation: none;
        cursor: progress;
        opacity: 0.85;
      }
      @keyframes q-share-beat {
        0%,
        100% {
          transform: scale(1);
        }
        50% {
          transform: scale(1.06);
        }
      }
    `,
  ],
})
export class QChildShareCard {
  protected readonly LocaleKeys = LocaleKeys;

  readonly sharing = input(false);
  readonly disabled = input(false);

  @Output() readonly share = new EventEmitter<void>();
}
