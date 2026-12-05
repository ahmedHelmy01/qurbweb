import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../core/network/error-mapper';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QErrorBox } from '../../../ui/error-box';
import { QSectionTitle } from '../../../ui/section-title';
import { ActiveChildStore } from '../data/active-child.store';
import { ChildReport, Report } from '../data/parent.models';
import { ParentRepository } from '../data/parent.repository';
import { QChildReportCard } from './child-report-card';
import { QDayStrip } from './day-strip';
import { QMonthCard } from './month-card';
import { QReportHeader, ReportPeriod } from './report-header';
import { SeriesKey, weekSeries } from './report-series';

interface Strip {
  readonly title: string;
  readonly values: readonly number[];
  readonly accent: string;
}

/**
 * `parent_reports_screen.dart`: the family hero with the week/month tabs, one
 * card per child, then the period section — 7-day strips for the week, the
 * totals card for the month. A section with no server data stays hidden.
 */
@Component({
  selector: 'q-reports-screen',
  imports: [TranslatePipe, QErrorBox, QSectionTitle, QReportHeader, QChildReportCard, QDayStrip, QMonthCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      <q-report-header [period]="period()" (changed)="setPeriod($event)" />

      @if (error(); as message) {
        <q-error-box [text]="message" />
      }
      @if (loading()) {
        <div class="q-card q-skeleton" aria-hidden="true"></div>
      }

      @if (report(); as data) {
        <section class="q-stack">
          <q-section-title [title]="LocaleKeys.parentReports.childrenSection | q" />
          @for (child of data.children; track child.id) {
            <q-child-report-card [child]="child" [streak]="streakFor(child.id)" />
          }
        </section>

        @if (serverReport(); as one) {
          <section class="q-stack">
            <q-section-title [title]="LocaleKeys.parentReports.serverSection | q" />
            <q-child-report-card [child]="one" [streak]="streakFor(one.id)" />
          </section>
        } @else if (serverError(); as message) {
          <p class="q-muted note">{{ message }}</p>
        }

        @if (period() === 'week' && strips().length > 0) {
          <section class="q-stack">
            <q-section-title [title]="LocaleKeys.parentReports.weekSection | q" />
            @for (strip of strips(); track strip.title) {
              <q-day-strip [title]="strip.title" [values]="strip.values" [accent]="strip.accent" />
            }
          </section>
        }

        @if (period() === 'month') {
          <section class="q-stack">
            <q-section-title [title]="LocaleKeys.parentReports.monthSummary | q" />
            <q-month-card [report]="data" />
          </section>
        }
      }
    </main>
  `,
  styles: [
    `
      .q-skeleton {
        block-size: 120px;
      }
      .note {
        margin-block: var(--q-space-3);
        text-align: center;
      }
    `,
  ],
})
export default class ReportsScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly store = inject(ActiveChildStore);
  private readonly repository = inject(ParentRepository);
  private readonly i18n = inject(I18nService);

  protected readonly period = signal<ReportPeriod>('week');
  protected readonly report = signal<Report | null>(null);
  protected readonly serverReport = signal<ChildReport | null>(null);
  protected readonly serverError = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.store.load();
    await this.load();
  }

  async setPeriod(next: ReportPeriod): Promise<void> {
    if (next === this.period()) return;
    this.period.set(next);
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    const result = this.period() === 'week' ? await this.repository.weeklyReport() : await this.repository.monthlyReport();
    if (result.ok) {
      this.report.set(result.data);
      this.error.set(null);
    } else {
      this.show(
        result.error.message,
        this.period() === 'week' ? LocaleKeys.parentReports.weeklyError : LocaleKeys.parentReports.monthlyError,
      );
    }
    await this.loadServerReport();
    this.loading.set(false);
  }

  /**
   * `reports/children/{id}` over the same window. Flutter never calls this — its
   * per-child card folds the family payload — so the screen shows the server's
   * own rows for the picked child next to them.
   */
  private async loadServerReport(): Promise<void> {
    const child = this.store.activeChild();
    this.serverReport.set(null);
    this.serverError.set(null);
    if (!child) return;

    const days = this.period() === 'week' ? 7 : 30;
    const to = new Date();
    const from = new Date(to.getTime() - (days - 1) * 86_400_000);
    const result = await this.repository.childReport(
      child.id,
      from.toISOString().slice(0, 10),
      to.toISOString().slice(0, 10),
    );
    if (result.ok) this.serverReport.set(result.data);
    else {
      this.serverError.set(
        resolveMessage(
          result.error.message ||
            this.i18n.t(LocaleKeys.parentReports.childReportError, { name: child.name }),
          this.i18n,
        ),
      );
    }
  }

  /** `children_provider` holds the streaks; the report payload does not. */
  protected streakFor(id: string): number {
    return this.store.children().find((child) => child.id === id)?.streakDays ?? 0;
  }

  /** `weekly_section.dart`: only the axes the backend actually filled. */
  protected readonly strips = computed<Strip[]>(() => {
    const data = this.report();
    if (!data || data.days.length === 0) return [];
    const has = (key: SeriesKey) => data.days.some((day) => positive(day, key));
    const out: Strip[] = [];
    for (const axis of ['prayers', 'hifz', 'study'] as const) {
      if (has(axis)) {
        out.push({
          title: this.i18n.t(axisTitle(axis)),
          values: weekSeries(data, axis),
          accent: axis === 'prayers' ? '#1E9E6B' : axis === 'hifz' ? '#BE8A2E' : '',
        });
      }
    }
    if (out.length === 0) {
      out.push({
        title: this.i18n.t(LocaleKeys.parentReports.dailyCompletion),
        values: weekSeries(data, 'completion'),
        accent: '',
      });
    }
    return out;
  });

  private show(message: string | null, fallback: LocaleKey): void {
    this.error.set(resolveMessage(message || this.i18n.t(fallback), this.i18n));
  }
}

const axisTitle = (axis: 'prayers' | 'hifz' | 'study'): LocaleKey =>
  axis === 'prayers'
    ? LocaleKeys.parentReports.prayersDaily
    : axis === 'hifz'
      ? LocaleKeys.parentReports.hifzDaily
      : LocaleKeys.parentReports.studyDaily;

const positive = (day: Report['days'][number], key: SeriesKey): boolean =>
  key === 'prayers'
    ? day.prayersTotal > 0
    : key === 'hifz'
      ? day.hifzPages > 0
      : key === 'study'
        ? day.studyMinutes > 0
        : true;
