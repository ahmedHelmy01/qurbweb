import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { QErrorBox } from '../../../ui/error-box';
import { QPageHeader } from '../../../ui/page-header';
import { RewardsStore } from '../data/rewards.store';
import { QBadgeGrid } from './badge-grid';
import { QRewardList } from './reward-list';
import { QStreakHero } from './streak-hero';

/**
 * `child_achievements_screen.dart`: the numbers, the shelf and the badges, each
 * read from its own endpoint and never assembled locally. The child has one write
 * here — request a reward — and the list is re-read straight after it, because the
 * waiting request only exists once the server says so.
 */
@Component({
  selector: 'q-achievements-screen',
  imports: [QErrorBox, QPageHeader, QBadgeGrid, QRewardList, QStreakHero],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      <q-page-header [title]="title()" />

      @if (store.error(); as message) {
        <q-error-box [text]="message" />
      }
      @if (store.notice(); as note) {
        <p class="q-banner q-banner--success" role="status">{{ note }}</p>
      }

      @if (store.loading() && store.summary() === null) {
        <div class="q-skeleton skeleton"></div>
      } @else if (store.summary(); as summary) {
        <q-streak-hero [summary]="summary" />
      }

      @if (store.summary(); as summary) {
        <q-reward-list
          [rewards]="store.rewards()"
          [busy]="store.busy()"
          (requested)="request($event)"
          (cancel)="cancel($event)"
        />
        <q-badge-grid [badges]="summary.badges" />
      } @else {
        <div class="q-skeleton skeleton"></div>
      }
    </main>
  `,
  styles: [
    `
      .skeleton {
        block-size: 120px;
        border-radius: var(--q-radius);
      }
    `,
  ],
})
export default class AchievementsScreen implements OnInit {
  protected readonly store = inject(RewardsStore);
  protected readonly LocaleKeys = LocaleKeys;

  private readonly i18n = inject(I18nService);

  protected readonly title = computed(() => this.i18n.t(LocaleKeys.childApp.achievementsTitle));

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  async request(rewardId: string): Promise<void> {
    await this.store.request(rewardId);
  }

  async cancel(requestId: string): Promise<void> {
    await this.store.cancel(requestId);
  }
}
