import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../core/network/error-mapper';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QChildTabs } from '../../../ui/child-tabs';
import { QErrorBox } from '../../../ui/error-box';
import { QSectionTitle } from '../../../ui/section-title';
import { ActiveChildStore } from '../data/active-child.store';
import { ParentFeedStore } from '../data/feed.store';
import {
  Achievement,
  ChildDevice,
  Dashboard,
  Insight,
  Report,
} from '../data/parent.models';
import { ParentRepository } from '../data/parent.repository';
import { QActivityFeed } from './activity-feed';
import { QChildCard } from './child-card';
import { QFamilyScoreCard } from './family-score-card';
import { QHomeHero } from './home-hero';
import { QInsights } from './insights-block';
import { QMoments } from './moments-block';
import { QTrust } from './trust-block';
import { QWeekPreview } from './week-preview';

/**
 * `parent_home_screen.dart`: hero → child tabs → family pulse → smart insights →
 * children → week report → moments → trust → activity, in the Flutter order and
 * reading only the fields the `api/v1` payloads carry.
 */
@Component({
  selector: 'q-home-screen',
  imports: [
    TranslatePipe,
    QErrorBox,
    QSectionTitle,
    QChildTabs,
    QHomeHero,
    QFamilyScoreCard,
    QInsights,
    QChildCard,
    QWeekPreview,
    QMoments,
    QTrust,
    QActivityFeed,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      @if (error() ?? feed.error(); as message) {
        <q-error-box [text]="message" />
      }

      <q-home-hero [score]="dashboard()?.score ?? 0" [childrenCount]="childrenCount()" />

      <q-child-tabs
        [children]="childList()"
        [activeId]="activeChildId()"
        (selected)="select($event)"
      />

      <q-family-score-card
        [score]="dashboard()?.score ?? 0"
        [delta]="dashboard()?.delta ?? ''"
        [pulse]="dashboard()?.pulse ?? []"
      />

      <q-insights
        [items]="insights()"
        [prediction]="dashboard()?.prediction ?? null"
        [busyId]="busyInsight()"
        (applied)="applyInsight($event)"
        (dismissed)="dismissInsight($event)"
      />

      <section class="q-stack">
        <q-section-title [title]="LocaleKeys.parentHome.childrenSection | q" [sub]="LocaleKeys.parentHome.childrenHint | q" emoji="👨‍👩‍👧" />
        <div class="grid">
          @for (child of childList(); track child.id) {
            <q-child-card [child]="child" (selected)="select($event)" />
          }
        </div>
      </section>

      <section class="q-stack">
        <q-section-title [title]="LocaleKeys.parentHome.reportsSection | q" [sub]="LocaleKeys.parentHome.reportsHint | q" emoji="📊" />
        <q-week-preview [children]="report()?.children ?? []" />
      </section>

      <section class="q-stack">
        <q-section-title
          [title]="LocaleKeys.parentHome.momentsSection | q"
          [sub]="activeChildName()"
          emoji="✨"
        />
        <q-moments [items]="achievements()" />
      </section>

      <section class="q-stack">
        <q-section-title
          [title]="LocaleKeys.parentHome.trustSection | q"
          [sub]="activeChildName()"
          emoji="🛡️"
        />
        <q-trust [items]="devices()" (detach)="detach($event)" />
      </section>

      <section class="q-stack">
        <q-section-title [title]="LocaleKeys.parentHome.activitySection | q" emoji="🔔" />
        <q-activity-feed
          [items]="feed.items()"
          [emptyKey]="LocaleKeys.parentDashboard.activityEmpty"
          (opened)="feed.markRead($event)"
          (readAll)="feed.markAll()"
        />
      </section>
    </main>
  `,
  styles: [
    `
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: var(--q-space-3);
      }
    `,
  ],
})
export default class HomeScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly store = inject(ActiveChildStore);
  private readonly repository = inject(ParentRepository);
  private readonly i18n = inject(I18nService);
  protected readonly feed = inject(ParentFeedStore);

  protected readonly dashboard = signal<Dashboard | null>(null);
  protected readonly insights = signal<readonly Insight[]>([]);
  protected readonly report = signal<Report | null>(null);
  protected readonly achievements = signal<readonly Achievement[]>([]);
  protected readonly devices = signal<readonly ChildDevice[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly busyInsight = signal<string | null>(null);

  protected readonly childList = this.store.children;
  protected readonly activeChildId = this.store.activeId;
  protected readonly childrenCount = computed(() => this.store.children().length);
  protected readonly activeChildName = computed(() => this.store.activeChild()?.name ?? '');

  async ngOnInit(): Promise<void> {
    await this.store.load();
    const storeFailure = this.store.error();
    if (storeFailure) this.error.set(storeFailure);
    await Promise.all([this.loadFamily(), this.feed.load()]);
    await this.loadChildScoped();
  }

  async select(id: string): Promise<void> {
    this.store.select(id);
    await this.loadChildScoped();
  }

  private async loadFamily(): Promise<void> {
    const [score, notes, week] = await Promise.all([
      this.repository.dashboard(),
      this.repository.insights(),
      this.repository.weeklyReport(),
    ]);
    if (score.ok) this.dashboard.set(score.data);
    else this.show(score.error.message, LocaleKeys.parentDashboard.errDashboard);
    if (notes.ok) this.insights.set(notes.data);
    if (week.ok) this.report.set(week.data);
  }

  private async loadChildScoped(): Promise<void> {
    const id = this.activeChildId();
    if (!id) return;
    const [badges, phones] = await Promise.all([
      this.repository.achievements(id),
      this.repository.devices(id),
    ]);
    if (badges.ok) this.achievements.set(badges.data);
    if (phones.ok) this.devices.set(phones.data);
  }

  private async applyInsight(id: string): Promise<void> {
    await this.runInsight(id, () => this.repository.applyInsight(id));
  }

  private async dismissInsight(id: string): Promise<void> {
    await this.runInsight(id, () => this.repository.dismissInsight(id));
  }

  /** The card the parent acted on leaves the list; the rest stay. */
  private async runInsight(id: string, call: () => Promise<{ ok: boolean }>): Promise<void> {
    this.busyInsight.set(id);
    const result = await call();
    if (result.ok) this.insights.update((list) => list.filter((item) => item.id !== id));
    else this.error.set(this.i18n.t(LocaleKeys.parentDashboard.errApplyInsight));
    this.busyInsight.set(null);
  }

  private async detach(deviceId: string): Promise<void> {
    const result = await this.repository.detachDevice(deviceId);
    if (result.ok) await this.loadChildScoped();
    else this.show(result.error.message, LocaleKeys.parentDashboard.trustError);
  }

  /** Server text first, the Flutter fallback string when the server said nothing. */
  private show(message: string | null, fallback: LocaleKey): void {
    this.error.set(
      resolveMessage(message || this.i18n.t(fallback), this.i18n),
    );
  }
}
