import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { formatHours, formatPages, hoursFromMinutes } from '../../../core/i18n/format';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { QProgressRow } from '../../../ui/progress-row';
import { Report } from '../data/parent.models';
import { avgCompletion, sumTotals } from './report-series';

const PRAYERS = '#1E9E6B';
const TASKS = '#7C5CFC';

/**
 * `monthly_section.dart`: the family totals of one period, read from each
 * child's own `totals` — the server's numbers, never a fold of visible rows.
 */
@Component({
  selector: 'q-month-card',
  imports: [QProgressRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card rows">
      @if (completion() !== null) {
        <q-progress-row [label]="completionLabel()" [ratio]="completion() ?? 0" />
      }
      @if (prayersTotal() > 0) {
        <q-progress-row
          [label]="prayersLabel()"
          [ratio]="prayersDone() / prayersTotal()"
          [accent]="PRAYERS"
        />
      }
      @if (tasksTotal() > 0) {
        <q-progress-row
          [label]="tasksLabel()"
          [ratio]="tasksDone() / tasksTotal()"
          [accent]="TASKS"
        />
      }

      @if (hasTotals()) {
        <hr />
        <p class="q-hint">{{ pagesInfo() }}</p>
        <p class="q-hint">{{ studyInfo() }}</p>
        <p class="q-hint">{{ pointsInfo() }}</p>
        <p class="q-hint">{{ activeInfo() }}</p>
      }
    </div>
  `,
  styles: [
    `
      .rows {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      hr {
        border: none;
        border-block-start: 1px solid var(--q-border);
        margin: 0;
      }
      p {
        margin: 0;
        font-weight: 700;
      }
    `,
  ],
})
export class QMonthCard {
  private readonly i18n = inject(I18nService);

  readonly report = input.required<Report>();

  protected readonly PRAYERS = PRAYERS;
  protected readonly TASKS = TASKS;
  protected readonly completionLabel = computed(() =>
    this.i18n.t(LocaleKeys.parentReports.avgCompletion),
  );

  protected readonly completion = computed(() => avgCompletion(this.report()));

  protected readonly prayersDone = computed(() => sumTotals(this.report(), ['prayers_done']));
  protected readonly prayersTotal = computed(() => sumTotals(this.report(), ['prayers_total']));
  protected readonly tasksDone = computed(() => sumTotals(this.report(), ['tasks_done']));
  protected readonly tasksTotal = computed(() => sumTotals(this.report(), ['tasks_total']));
  protected readonly pages = computed(() => sumTotals(this.report(), ['memorization_pages', 'hifz_pages']));
  protected readonly minutes = computed(() => sumTotals(this.report(), ['study_minutes', 'study_hours']));
  protected readonly points = computed(() => sumTotals(this.report(), ['points_earned', 'points']));
  protected readonly activeDays = computed(() => sumTotals(this.report(), ['active_days']));

  /** `count(done, total)` — the same `4/5` the Flutter row builds. */
  protected readonly prayersLabel = computed(() =>
    this.i18n.t(LocaleKeys.parentReports.prayersWithCount, {
      count: `${Math.round(this.prayersDone())}/${Math.round(this.prayersTotal())}`,
    }),
  );
  protected readonly tasksLabel = computed(() =>
    this.i18n.t(LocaleKeys.parentReports.tasksWithCount, {
      count: `${Math.round(this.tasksDone())}/${Math.round(this.tasksTotal())}`,
    }),
  );

  // Each line only exists when its own total does, so the card never prints "0".
  protected readonly pagesInfo = computed(() =>
    this.pages() > 0
      ? this.i18n.t(LocaleKeys.parentReports.hifzPagesInfo, { pages: formatPages(this.i18n, this.pages()) })
      : '',
  );
  protected readonly studyInfo = computed(() =>
    this.minutes() > 0
      ? this.i18n.t(LocaleKeys.parentReports.studyHoursInfo, {
          hours: formatHours(this.i18n, hoursFromMinutes(this.minutes())),
        })
      : '',
  );
  protected readonly pointsInfo = computed(() =>
    this.points() > 0
      ? this.i18n.t(LocaleKeys.parentReports.pointsInfo, { points: Math.round(this.points()) })
      : '',
  );
  protected readonly activeInfo = computed(() =>
    this.activeDays() > 0
      ? this.i18n.t(LocaleKeys.parentReports.activeDaysInfo, { days: Math.round(this.activeDays()) })
      : '',
  );

  protected readonly hasTotals = computed(() => this.pagesInfo() !== '' || this.studyInfo() !== '' || this.pointsInfo() !== '' || this.activeInfo() !== '');
}
