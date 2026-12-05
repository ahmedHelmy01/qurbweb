import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * The weekly pulse the Flutter home card draws: one bar per day, height
 * proportional to that day's completion. It renders the server's 0..1 ratios
 * as-is and never invents a missing day.
 */
@Component({
  selector: 'q-pulse',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chart" role="img" [attr.aria-label]="label()">
      @for (bar of bars(); track $index) {
        <span class="bar" [style.height.%]="bar"></span>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .chart {
        display: flex;
        align-items: flex-end;
        gap: 5px;
        block-size: 54px;
      }
      .bar {
        flex: 1;
        min-block-size: 5px;
        border-radius: 4px;
        background: color-mix(in srgb, var(--q-primary) 22%, transparent);
        transition: height 320ms var(--q-transition);
      }
      .bar:last-child {
        background: var(--q-primary);
      }
    `,
  ],
})
export class QPulse {
  readonly values = input.required<readonly number[]>();
  readonly label = input('');

  /** Bar heights are relative to the busiest day, as the Flutter chart does. */
  protected readonly bars = computed(() => {
    const peak = Math.max(...this.values(), 0.0001);
    return this.values().map((value) => Math.max(4, Math.round((Math.max(0, value) / peak) * 100)));
  });
}
