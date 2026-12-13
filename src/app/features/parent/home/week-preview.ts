import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QPulse } from '../../../ui/pulse';
import { ChildReport } from '../data/parent.models';

/**
 * `parent_home.reports_section` — the week per child: seven bars plus the four
 * counters the Flutter card lists. Everything is summed from `totals` the
 * report endpoint sent; the client adds no numbers of its own.
 */
@Component({
  selector: 'q-week-preview',
  imports: [TranslatePipe, QPulse],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (children().length === 0) {
      <div class="q-card q-empty">
        <span class="q-empty__emoji" aria-hidden="true">📊</span>
        <span>{{ LocaleKeys.parentDashboard.chartsEmpty | q }}</span>
      </div>
    }

    @for (child of children(); track child.id) {
      <section class="q-card kid">
        <header class="head">
          <span class="avatar" aria-hidden="true">{{ child.avatarEmoji }}</span>
          <strong>{{ child.name }}</strong>
          <span class="q-chip">
            {{ LocaleKeys.parentReports.percent | q: { value: Math.round(child.averages * 100) } }}
          </span>
        </header>

        <q-pulse [values]="series(child)" />

        <ul class="metrics">
          <li>
            {{
              LocaleKeys.parentDashboard.prayersProgress
                | q: { done: total(child, 'prayers_done'), total: total(child, 'prayers_total') }
            }}
          </li>
          <li>{{ LocaleKeys.parentDashboard.metricTasksDone | q }}: {{ total(child, 'tasks_done') }}</li>
          <li>{{ LocaleKeys.parentDashboard.metricHifz | q }}: {{ total(child, 'hifz_pages') }}</li>
          <li>{{ LocaleKeys.parentDashboard.metricStudy | q }}: {{ hours(child) }}</li>
        </ul>
      </section>
    }
  `,
  styles: [
    `
      :host {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: var(--q-space-3);
      }
      .kid {
        border: 1px solid color-mix(in srgb, var(--q-border) 75%, transparent);
      }
      .head {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        margin-block-end: var(--q-space-3);
      }
      .head strong {
        font-size: 16px;
        font-weight: 900;
      }
      .avatar {
        display: grid;
        place-items: center;
        inline-size: 38px;
        block-size: 38px;
        border-radius: 50%;
        background: var(--q-primary-light);
        font-size: 20px;
      }
      .head .q-chip {
        margin-inline-start: auto;
      }
      .metrics {
        list-style: none;
        margin: var(--q-space-3) 0 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
        gap: 6px var(--q-space-3);
        font-size: 13px;
        color: var(--q-text-secondary);
        font-weight: 700;
      }
    `,
  ],
})
export class QWeekPreview {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly Math = Math;

  readonly children = input<readonly ChildReport[]>([]);

  protected series(child: ChildReport): number[] {
    return child.days.map((day) => day.completion);
  }

  protected total(child: ChildReport, key: string): number {
    return child.totals[key] ?? 0;
  }

  /** Minutes arrive from the server; the Flutter card shows them as hours. */
  protected hours(child: ChildReport): number {
    return Math.round((this.total(child, 'study_minutes') / 60) * 10) / 10;
  }
}
