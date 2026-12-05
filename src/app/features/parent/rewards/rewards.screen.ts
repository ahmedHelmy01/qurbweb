import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QChildTabs } from '../../../ui/child-tabs';
import { QPageHeader } from '../../../ui/page-header';
import { QSectionTitle } from '../../../ui/section-title';
import { ActiveChildStore } from '../data/active-child.store';
import { NewReward } from './data/rewards.repository';
import { ParentRewardsStore } from './data/rewards.store';
import { QRewardAddSheet } from './add-reward';
import { QRewardCatalogue, QRewardInbox } from './rewards-panel';

/**
 * `rewards_screen.dart`: the picked child's reward shelf and the family's waiting
 * requests, on one screen. `GET /rewards?child_id=` and `GET /reward-requests`
 * are read together on open and whenever the child changes; adding, deleting and
 * deciding each re-read only the list the server just touched.
 */
@Component({
  selector: 'q-parent-rewards-screen',
  imports: [
    QChildTabs,
    QPageHeader,
    QRewardAddSheet,
    QRewardCatalogue,
    QRewardInbox,
    QSectionTitle,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-page-header [title]="title()" />

    <div class="q-stack q-page">
      <q-child-tabs [children]="children()" [activeId]="activeId()" (selected)="pick($event)" />

      @if (!activeId()) {
        <p class="q-muted">{{ LocaleKeys.parentLocation.selectChildFirst | q }}</p>
      } @else {
        <q-section-title
          [title]="LocaleKeys.parentChildren.rewardsSectionTitle | q"
          [action]="LocaleKeys.parentChildren.rewardNewTitle | q"
          (actionPressed)="toggle()"
        />

        @if (adding()) {
          <q-reward-add [busy]="rewards.busy()" (saved)="add($event)" (cancelled)="close()" />
        }

        @if (rewards.loading()) {
          <div class="q-skeleton" aria-hidden="true"></div>
        }

        @if (rewards.notice(); as text) {
          <p class="q-banner q-banner--success" role="status">{{ text }}</p>
        }
        @if (rewards.actionError(); as text) {
          <p class="q-banner q-banner--error" role="alert">{{ text }}</p>
        }

        <q-reward-catalogue
          [rewards]="rewards.rewards()"
          [busy]="rewards.busy()"
          [error]="rewards.listError()"
          (removed)="remove($event)"
        />

        <q-section-title [title]="LocaleKeys.parentChildren.pendingRequestsTitle | q" />

        <q-reward-inbox
          [requests]="rewards.requests()"
          [busy]="rewards.busy()"
          [error]="rewards.inboxError()"
          (decided)="decide($event)"
        />
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .q-skeleton {
        block-size: 96px;
      }
    `,
  ],
})
export default class RewardsScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly family = inject(ActiveChildStore);
  private readonly rewards = inject(ParentRewardsStore);
  private readonly i18n = inject(I18nService);

  protected readonly children = this.family.children;
  protected readonly activeId = this.family.activeId;

  /** The Flutter dialog is a modal; the web keeps the sheet under the section head. */
  protected readonly adding = signal(false);

  protected readonly title = computed(() => {
    const name = this.family.activeChild()?.name ?? '';
    return name === ''
      ? this.i18n.t(LocaleKeys.parentChildren.rewardsSectionTitle)
      : this.i18n.t(LocaleKeys.parentChildren.rewardsTitleWithName, { childName: name });
  });

  async ngOnInit(): Promise<void> {
    await this.family.load();
    await this.rewards.load();
  }

  protected async pick(id: string): Promise<void> {
    this.family.select(id);
    await this.rewards.load();
  }

  protected toggle(): void {
    this.adding.update((open) => !open);
  }

  protected close(): void {
    this.adding.set(false);
  }

  /** A reward that landed stays on the shelf view: the sheet closes, as in Flutter. */
  protected async add(values: NewReward): Promise<void> {
    if (await this.rewards.add(values)) this.close();
  }

  protected async remove(rewardId: string): Promise<void> {
    await this.rewards.remove(rewardId);
  }

  protected async decide(event: { requestId: string; approve: boolean }): Promise<void> {
    await this.rewards.decide(event.requestId, event.approve);
  }
}
