import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  inject,
  input,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QRewardRow } from '../../../ui/reward-row';
import { ParentReward, RewardRequest } from '../data/parent.models';

/** The Flutter pink the waiting-request card wears on every screen. */
const REQUEST_ACCENT = '#EC4899';

const HINT = `
  .hint {
    margin: 0;
    text-align: center;
    font-size: var(--q-size-sm);
    color: var(--q-text-secondary);
  }
  .rows {
    display: flex;
    flex-direction: column;
    gap: var(--q-space-3);
  }
  .kill,
  .yes,
  .no {
    border: none;
    background: transparent;
    font-size: var(--q-size-xs);
    font-weight: 800;
    cursor: pointer;
    padding: 6px 8px;
    border-radius: var(--q-radius-sm);
  }
  .kill {
    color: var(--q-error);
  }
  .yes {
    color: var(--q-success);
  }
  .no {
    color: var(--q-error);
  }
  .kill:hover,
  .yes:hover,
  .no:hover {
    background: color-mix(in srgb, currentColor 12%, transparent);
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

/**
 * `server_rewards_section.dart`: the picked child's shelf, priced by the server,
 * with the parent's one verb — delete. A reward the server never priced shows no
 * cost line rather than a zero.
 */
@Component({
  selector: 'q-reward-catalogue',
  imports: [QRewardRow, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error()) {
      <p class="q-banner q-banner--error" role="alert">{{ error() }}</p>
    } @else if (rewards().length === 0) {
      <p class="q-card hint">{{ LocaleKeys.parentChildren.noRewardsHint | q }}</p>
    } @else {
      <div class="rows">
        @for (reward of rewards(); track reward.id) {
          <q-reward-row [title]="reward.title" [notes]="notes(reward)">
            <button
              type="button"
              class="kill"
              [disabled]="busy()"
              [attr.aria-label]="LocaleKeys.common.delete | q"
              (click)="removed.emit(reward.id)"
            >
              {{ LocaleKeys.common.delete | q }}
            </button>
          </q-reward-row>
        }
      </div>
    }
  `,
  styles: [HINT],
})
export class QRewardCatalogue {
  protected readonly LocaleKeys = LocaleKeys;
  private readonly i18n = inject(I18nService);

  readonly rewards = input.required<readonly ParentReward[]>();
  readonly busy = input(false);
  readonly error = input<string | null>(null);

  @Output() readonly removed = new EventEmitter<string>();

  protected notes(reward: ParentReward): string[] {
    return reward.cost === null
      ? []
      : [this.i18n.t(LocaleKeys.parentChildren.costLabel, { cost: String(reward.cost) })];
  }
}

/**
 * `server_reward_requests_section.dart`: the children's asks, each with the two
 * decisions the API takes. The name and the reward both come from the request
 * row — nothing here is guessed.
 */
@Component({
  selector: 'q-reward-inbox',
  imports: [QRewardRow, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error()) {
      <p class="q-banner q-banner--error" role="alert">{{ error() }}</p>
    } @else if (requests().length === 0) {
      <p class="q-card hint">{{ LocaleKeys.parentChildren.noPendingRequestsHint | q }}</p>
    } @else {
      <div class="rows">
        @for (ask of requests(); track ask.id) {
          <q-reward-row
            [emoji]="ask.iconEmoji || '🎁'"
            [wait]="true"
            [accent]="REQUEST_ACCENT"
            [title]="line(ask)"
            [notes]="notes(ask)"
          >
            <button
              type="button"
              class="yes"
              [disabled]="busy()"
              (click)="decided.emit({ requestId: ask.id, approve: true })"
            >
              {{ LocaleKeys.parentChildren.accept | q }}
            </button>
            <button
              type="button"
              class="no"
              [disabled]="busy()"
              (click)="decided.emit({ requestId: ask.id, approve: false })"
            >
              {{ LocaleKeys.parentChildren.reject | q }}
            </button>
          </q-reward-row>
        }
      </div>
    }
  `,
  styles: [HINT],
})
export class QRewardInbox {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly REQUEST_ACCENT = REQUEST_ACCENT;
  private readonly i18n = inject(I18nService);

  readonly requests = input.required<readonly RewardRequest[]>();
  readonly busy = input(false);
  readonly error = input<string | null>(null);

  @Output() readonly decided = new EventEmitter<{ requestId: string; approve: boolean }>();

  protected line(ask: RewardRequest): string {
    return this.i18n.t(LocaleKeys.parentChildren.requestTitleLine, {
      childName: ask.childName,
      reward: ask.rewardTitle,
    });
  }

  protected notes(ask: RewardRequest): string[] {
    return ask.pointsSpent === null
      ? []
      : [this.i18n.t(LocaleKeys.parentRewardForm.pointsSpent, { points: String(ask.pointsSpent) })];
  }
}
