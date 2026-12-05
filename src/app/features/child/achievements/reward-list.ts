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
import { QButton } from '../../../ui/button';
import { QRewardRow } from '../../../ui/reward-row';
import { QSectionTitle } from '../../../ui/section-title';
import { ChildReward } from '../data/child.models';

/**
 * `achievement_rewards_card.dart`: what the parent put on the shelf and the one
 * verb the child has — a request with an empty body. A reward with a waiting
 * request offers a cancel instead, and the cost is the server's number or nothing
 * at all.
 */
@Component({
  selector: 'q-reward-list',
  imports: [TranslatePipe, QButton, QRewardRow, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-stack">
      <q-section-title [title]="LocaleKeys.childApp.rewardsTitle | q" />
      @if (rewards().length === 0) {
        <p class="q-empty">{{ LocaleKeys.childApp.rewardsEmpty | q }}</p>
      } @else {
        <div class="rows">
          @for (reward of rewards(); track reward.id) {
            <q-reward-row
              [emoji]="reward.emoji || '🎁'"
              [title]="reward.title"
              [notes]="notes(reward)"
              [flag]="true"
            >
              @if (reward.isRequested && reward.requestId) {
                <q-button
                  variant="outline"
                  [block]="false"
                  [disabled]="busy()"
                  (pressed)="drop(reward)"
                >
                  {{ LocaleKeys.common.cancel | q }}
                </q-button>
              } @else {
                <q-button
                  variant="gradient"
                  [block]="false"
                  [disabled]="busy()"
                  (pressed)="requested.emit(reward.id)"
                >
                  {{ LocaleKeys.childApp.rewardsRequestBtn | q }}
                </q-button>
              }
            </q-reward-row>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .rows {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
    `,
  ],
})
export class QRewardList {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly i18n = inject(I18nService);

  readonly rewards = input.required<readonly ChildReward[]>();
  readonly busy = input(false);

  @Output() readonly requested = new EventEmitter<string>();
  @Output() readonly cancel = new EventEmitter<string>();

  /** Only a row the server gave a request id for can be dropped. */
  protected drop(reward: ChildReward): void {
    if (reward.requestId !== null) this.cancel.emit(reward.requestId);
  }

  /** The cost only when the server priced it, then the waiting flag the child caused. */
  protected notes(reward: ChildReward): string[] {
    return [
      ...(reward.points === null
        ? []
        : [
            this.i18n.t(LocaleKeys.childApp.rewardsPoints, {
              points: String(reward.points),
            }),
          ]),
      ...(reward.isRequested ? [this.i18n.t(LocaleKeys.childApp.rewardsPending)] : []),
    ];
  }
}
