import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** `AppLoader` / `AppShimmer` stand-in for the first paint of a screen. */
@Component({
  selector: 'q-loader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap">
      <span class="ring" aria-hidden="true"></span>
      @if (text()) {
        <span class="text">{{ text() }}</span>
      }
    </div>
  `,
  styles: [
    `
      .wrap {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 18px;
        color: var(--q-text-secondary);
        font-size: var(--q-size-sm);
        font-weight: 700;
      }
      .ring {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 2.5px solid var(--q-primary-light);
        border-top-color: var(--q-primary);
        animation: q-spin 0.8s linear infinite;
      }
      @keyframes q-spin {
        to {
          transform: rotate(360deg);
        }
      }
    `,
  ],
})
export class QLoader {
  readonly text = input<string>();
}
