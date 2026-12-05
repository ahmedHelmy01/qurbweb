import { Injectable, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { ApiResult } from '../../../core/network/api-result';
import { failureReason, resolveMessage } from '../../../core/network/error-mapper';
import { AchievementsSummary, ChildReward } from './child.models';
import { RewardsRepository } from './rewards.repository';

/**
 * `child_achievements_screen.dart`: one request for the badges and their scalars,
 * one for the rewards the parent set. A tap on the request button is the only
 * write, and the list is re-read after it because the waiting request id exists
 * only on the server. Nothing here counts, sums or invents a number.
 */
@Injectable({ providedIn: 'root' })
export class RewardsStore {
  private readonly repository = inject(RewardsRepository);
  private readonly i18n = inject(I18nService);

  readonly summary = signal<AchievementsSummary | null>(null);
  readonly rewards = signal<readonly ChildReward[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const [badges, prizes] = await Promise.all([
      this.repository.achievements(),
      this.repository.rewards(),
    ]);
    if (badges.ok) this.summary.set(badges.data);
    if (prizes.ok) this.rewards.set(prizes.data);
    this.error.set(failureReason(badges, this.i18n) ?? failureReason(prizes, this.i18n));
    this.loading.set(false);
  }

  async request(rewardId: string): Promise<void> {
    await this.write(this.repository.request(rewardId), LocaleKeys.childApp.rewardsRequestSent);
  }

  /** A cancel gets no toast: the row itself goes back to being requestable. */
  async cancel(requestId: string): Promise<void> {
    await this.write(this.repository.cancel(requestId), null);
  }

  private async write(
    request: Promise<ApiResult<unknown>>,
    success: LocaleKey | null,
  ): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.notice.set(null);
    const result = await request;
    if (result.ok) {
      this.notice.set(success === null ? null : this.i18n.t(success));
      await this.reload();
    } else {
      this.error.set(resolveMessage(result.error.message, this.i18n));
    }
    this.busy.set(false);
  }

  private async reload(): Promise<void> {
    const prizes = await this.repository.rewards();
    if (prizes.ok) this.rewards.set(prizes.data);
  }
}
