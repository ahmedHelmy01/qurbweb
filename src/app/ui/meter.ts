import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** `AppProgress`: the thin rounded completion bar used on cards and tabs. */
@Component({
  selector: 'q-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="track"
      role="progressbar"
      [attr.aria-valuenow]="clamped()"
      aria-valuemin="0"
      aria-valuemax="100"
      [style.--q-meter-color]="color() || null"
    >
      <span class="fill" [style.width.%]="clamped()"></span>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .track {
        block-size: 8px;
        border-radius: var(--q-radius-pill);
        background: color-mix(in srgb, var(--q-meter-color, var(--q-primary)) 12%, transparent);
        overflow: hidden;
      }
      .fill {
        display: block;
        block-size: 100%;
        border-radius: inherit;
        background: var(--q-meter-color, var(--q-gradient-brand));
        transition: width 420ms var(--q-transition);
      }
      :host(.q-meter--on-primary) .track {
        background: rgba(255, 255, 255, 0.28);
      }
      :host(.q-meter--on-primary) .fill {
        background: var(--q-text-on-primary);
      }
    `,
  ],
})
export class QMeter {
  /** 0..100 — callers pass the server's percentage, not a client-side guess. */
  readonly percent = input(0);
  /** The report axes each carry their own accent; default stays the brand. */
  readonly color = input('');

  protected clamped = computed(() => Math.min(100, Math.max(0, Math.round(this.percent()))));
}
