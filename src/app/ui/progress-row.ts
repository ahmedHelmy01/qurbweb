import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../core/i18n/i18n.service';
import { LocaleKeys } from '../core/i18n/locale-keys';
import { QMeter } from './meter';

/** `_ProgressRow` / `MonthRow`: caption, coloured figure, and the meter. */
@Component({
  selector: 'q-progress-row',
  imports: [QMeter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row">
      <span class="label">{{ label() }}</span>
      <span class="value" [style.color]="accent() || undefined">{{ figure() }}</span>
    </div>
    <q-meter [percent]="clamped()" [color]="accent()" />
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--q-space-2);
      }
      .label {
        font-size: var(--q-size-sm);
        font-weight: 700;
        color: var(--q-text-secondary);
      }
      .value {
        font-size: var(--q-size-sm);
        font-weight: 800;
        flex: none;
      }
      q-meter {
        margin-block-start: 5px;
      }
    `,
  ],
})
export class QProgressRow {
  private readonly i18n = inject(I18nService);

  readonly label = input.required<string>();
  /** 0..1 — the ratio the server sent, never a client-side guess. */
  readonly ratio = input.required<number>();
  /** Counts or formatted pages; when empty the row prints `{value}%`. */
  readonly valueLabel = input('');
  readonly accent = input('');

  protected readonly figure = computed(() =>
    this.valueLabel()
      ? this.valueLabel()
      : this.i18n.t(LocaleKeys.parentReports.percent, { value: this.clamped() }),
  );

  protected readonly clamped = computed(() =>
    Math.min(100, Math.max(0, Math.round(this.ratio() * 100))),
  );
}
