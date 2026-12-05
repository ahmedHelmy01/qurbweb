import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';

/**
 * `weekly_summary_strip.dart`: one bar per weekday, heights already normalised
 * to 0..1 by `normalizeWeek`, and the axis accent Flutter paints them with.
 */
@Component({
  selector: 'q-day-strip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card">
      <h4>{{ title() }}</h4>
      <div class="chart" role="img" [attr.aria-label]="title()" [style.--q-accent]="accent() || null">
        @for (day of days(); track $index) {
          <div class="column">
            <span class="track">
              <span class="bar" [style.height.%]="height(values()[$index])"></span>
            </span>
            <span class="name">{{ day }}</span>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      h4 {
        margin: 0 0 var(--q-space-3);
        font-size: var(--q-size-sm);
        font-weight: 800;
      }
      .chart {
        display: flex;
        justify-content: space-between;
        gap: var(--q-space-1);
      }
      .column {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        flex: 1;
      }
      .track {
        display: flex;
        align-items: flex-end;
        justify-content: center;
        block-size: 50px;
        inline-size: 100%;
      }
      .bar {
        inline-size: 26px;
        border-radius: 6px;
        background: linear-gradient(
          180deg,
          var(--q-accent, var(--q-primary)),
          color-mix(in srgb, var(--q-accent, var(--q-primary)) 40%, transparent)
        );
        transition: height 320ms var(--q-transition);
      }
      .name {
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-text-hint);
      }
    `,
  ],
})
export class QDayStrip {
  private readonly i18n = inject(I18nService);

  readonly title = input.required<string>();
  readonly values = input.required<readonly number[]>();
  readonly accent = input('');

  protected readonly days = computed(() => this.i18n.t(LocaleKeys.parentReports.weekDays).split(','));

  protected height = (value: number | undefined): number => Math.round((value ?? 0) * 100);
}
