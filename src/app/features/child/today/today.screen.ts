import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QErrorBox } from '../../../ui/error-box';
import { QIcon } from '../../../ui/icon';
import { QSectionTitle } from '../../../ui/section-title';
import { QPrayerStrip } from '../../shared/prayers/prayer-strip';
import { PrayerTimesStore } from '../../shared/prayers/prayer-times.store';
import { ChildChecklistStore } from '../data/checklist.store';
import { QChildHero } from './child-hero';
import { QChildTasks } from './task-list';
import { QTrustNote } from './trust-note';

/**
 * `child_home_screen.dart` — hero, prayer chips, today's tasks and the trust
 * note, in the Flutter order. Every number is the server's: the checklist is
 * read once and re-read after a POST, never mirrored locally.
 */
@Component({
  selector: 'q-today-screen',
  imports: [
    TranslatePipe,
    QErrorBox,
    QIcon,
    QSectionTitle,
    QChildHero,
    QPrayerStrip,
    QChildTasks,
    QTrustNote,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      @if (store.error(); as message) {
        <q-error-box [text]="message" />
      }
      @if (store.cheer(); as note) {
        <p class="q-banner q-banner--success" role="status">{{ note }}</p>
      }

      <q-child-hero
        [progress]="store.totals().progress"
        [streak]="store.streak()"
        [subtitle]="store.subtitle()"
        [avatar]="avatar()"
        [tier]="store.tier()"
      />

      <button
        type="button"
        class="q-btn q-btn--ghost refresh"
        [disabled]="store.loading()"
        (click)="refresh()"
      >
        <q-icon name="refresh" [size]="16" />
        <span>{{ LocaleKeys.common.retry | q }}</span>
      </button>

      <section class="q-stack">
        <q-section-title [title]="LocaleKeys.childApp.homePrayersTitle | q" />
        <q-prayer-strip
          [prayers]="store.prayers()"
          [busyKey]="store.busyPrayer()"
          [times]="prayerTimes.times()"
          (logged)="store.logPrayer($event)"
        />
      </section>

      <section class="q-stack">
        <q-section-title [title]="LocaleKeys.childApp.homeTasksTitle | q" />
        <q-child-tasks
          [tasks]="store.tasks()"
          [loaded]="store.loaded()"
          [busyId]="store.busyTask()"
          (complete)="store.completeTask($event)"
        />
      </section>

      <q-trust-note />
    </main>
  `,
  styles: [
    `
      .refresh {
        inline-size: fit-content;
        margin-inline-start: auto;
        min-height: 36px;
        padding-inline: var(--q-space-3);
        font-size: var(--q-size-sm);
      }
    `,
  ],
})
export default class TodayScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly store = inject(ChildChecklistStore);
  protected readonly prayerTimes = inject(PrayerTimesStore);

  protected readonly avatar = computed(() => this.store.profile()?.avatar ?? '🧒');

  async ngOnInit(): Promise<void> {
    await Promise.all([this.store.load(), this.prayerTimes.load()]);
  }

  /** The web twin of pull-to-refresh: bypasses the cache and re-reads. */
  async refresh(): Promise<void> {
    this.store.cheer.set(null);
    await Promise.all([this.store.refresh(), this.prayerTimes.load(true)]);
  }
}
