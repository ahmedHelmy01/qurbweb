import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { formatHours, formatPages, hoursFromMinutes } from '../../../core/i18n/format';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { QProgressRow } from '../../../ui/progress-row';
import { ChildReport } from '../data/parent.models';
import { childTotal } from './report-series';

const PRAYERS = '#1E9E6B';
const HIFZ = '#BE8A2E';

/**
 * `server_child_report.dart` + `child_report_card.dart`: the three axes of one
 * child over the selected period, with the streak badge the summary carries.
 */
@Component({
  selector: 'q-child-report-card',
  imports: [QProgressRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="q-card">
      <header class="top">
        <span class="emoji" aria-hidden="true">{{ child().avatarEmoji }}</span>
        <strong class="name">{{ child().name }}</strong>
        <span class="badge">{{ badge() }}</span>
      </header>

      <div class="rows">
        @if (prayersTotal() > 0) {
          <q-progress-row
            [label]="prayersLabel()"
            [ratio]="prayersDone() / prayersTotal()"
            [valueLabel]="prayersText()"
            [accent]="PRAYERS"
          />
        }
        <q-progress-row
          [label]="hifzLabel()"
          [ratio]="pages() / 7"
          [valueLabel]="pagesText()"
          [accent]="HIFZ"
        />
        <q-progress-row [label]="studyLabel()" [ratio]="hours() / 7" [valueLabel]="hoursText()" />
      </div>
    </article>
  `,
  styles: [
    `
      article {
        padding: var(--q-space-4);
      }
      .top {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .emoji {
        font-size: 26px;
        flex: none;
      }
      .name {
        font-size: var(--q-size-md);
        font-weight: 900;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .badge {
        margin-inline-start: auto;
        flex: none;
        padding: 4px 10px;
        border-radius: var(--q-radius-pill);
        background: color-mix(in srgb, #1e9e6b 10%, transparent);
        color: #1e9e6b;
        font-size: var(--q-size-xs);
        font-weight: 800;
      }
      .rows {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
        margin-block-start: var(--q-space-4);
      }
    `,
  ],
})
export class QChildReportCard {
  private readonly i18n = inject(I18nService);

  readonly child = input.required<ChildReport>();
  /** From the children list — the report payload carries no streak. */
  readonly streak = input(0);

  protected readonly PRAYERS = PRAYERS;
  protected readonly HIFZ = HIFZ;

  // `t()` reads the language signal, so these computeds follow a language switch.
  protected readonly prayersLabel = computed(() => this.i18n.t(LocaleKeys.parentReports.prayersDaily));
  protected readonly hifzLabel = computed(() => this.i18n.t(LocaleKeys.parentReports.hifzDaily));
  protected readonly studyLabel = computed(() => this.i18n.t(LocaleKeys.parentReports.studyDaily));

  protected readonly prayersDone = computed(() => childTotal(this.child(), ['prayers_done']));
  protected readonly prayersTotal = computed(() => childTotal(this.child(), ['prayers_total']));
  protected readonly pages = computed(() => childTotal(this.child(), ['memorization_pages', 'hifz_pages']));
  protected readonly minutes = computed(() =>
    childTotal(this.child(), ['study_minutes', 'study_hours']),
  );
  protected readonly hours = computed(() => hoursFromMinutes(this.minutes()));
  protected readonly tasksDone = computed(() => childTotal(this.child(), ['tasks_done']));

  protected readonly prayersText = computed(() =>
    this.i18n.t(LocaleKeys.parentDashboard.prayersProgress, {
      done: Math.round(this.prayersDone()),
      total: Math.round(this.prayersTotal()),
    }),
  );
  protected readonly pagesText = computed(() => formatPages(this.i18n, this.pages()));
  protected readonly hoursText = computed(() => formatHours(this.i18n, this.hours()));

  /** The same three-way badge rule as `ServerChildReport`. */
  protected readonly badge = computed(() => {
    if (this.streak() > 0) return this.i18n.t(LocaleKeys.parentReports.badgeStreak, { days: this.streak() });
    if (this.tasksDone() > 0) {
      return this.i18n.t(LocaleKeys.parentReports.badgeTasksDone, { tasks: Math.round(this.tasksDone()) });
    }
    return this.i18n.t(LocaleKeys.parentReports.badgeStarting);
  });
}
