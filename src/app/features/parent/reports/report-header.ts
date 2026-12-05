import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';

export type ReportPeriod = 'week' | 'month';

/**
 * `report_header_card.dart`: the branded hero with the two real range tabs —
 * week reads `reports/weekly`, month reads `reports/monthly`.
 */
@Component({
  selector: 'q-report-header',
  imports: [TranslatePipe, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="q-hero">
      <div class="lines">
        <h1 class="q-hero__title">{{ LocaleKeys.parentReports.title | q }}</h1>
        <p class="sub">{{ LocaleKeys.parentReports.subtitle | q }}</p>
        <div class="chips" role="group">
          @for (option of OPTIONS; track option[0]) {
            <button
              type="button"
              class="chip"
              [class.chip--on]="period() === option[0]"
              [attr.aria-pressed]="period() === option[0]"
              (click)="changed.emit(option[0])"
            >
              {{ option[1] | q }}
            </button>
          }
        </div>
      </div>
      <span class="mark" aria-hidden="true"><q-icon name="chart" [size]="30" /></span>
    </header>
  `,
  styles: [
    `
      header {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
      }
      .sub {
        margin: 0;
        font-size: var(--q-size-sm);
        opacity: 0.85;
      }
      .chips {
        margin-top: 14px;
        display: flex;
        gap: var(--q-space-2);
      }
      .chip {
        border: 1px solid rgba(255, 255, 255, 0.35);
        background: rgba(255, 255, 255, 0.18);
        color: #fff;
        border-radius: var(--q-radius-pill);
        padding: 7px 14px;
        font: inherit;
        font-size: var(--q-size-xs);
        font-weight: 700;
        cursor: pointer;
        transition: background var(--q-transition), color var(--q-transition);
      }
      .chip--on {
        border-color: transparent;
        background: var(--q-surface);
        color: var(--q-primary);
      }
      .mark {
        margin-inline-start: auto;
        flex: none;
        display: grid;
        place-items: center;
        inline-size: 56px;
        block-size: 56px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.18);
      }
    `,
  ],
})
export class QReportHeader {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly OPTIONS = [
    ['week', LocaleKeys.parentReports.currentWeek],
    ['month', LocaleKeys.childShared.month],
  ] as const;

  readonly period = input.required<ReportPeriod>();

  @Output() readonly changed = new EventEmitter<ReportPeriod>();
}
