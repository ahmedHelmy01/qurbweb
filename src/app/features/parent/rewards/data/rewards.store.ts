import { Injectable, inject, signal } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../../core/i18n/locale-keys';
import { ApiResult } from '../../../../core/network/api-result';
import { failureReason, resolveMessage } from '../../../../core/network/error-mapper';
import { ActiveChildStore } from '../../data/active-child.store';
import { ParentReward, RewardRequest } from '../../data/parent.models';
import { NewReward, ParentRewardsRepository } from './rewards.repository';

/**
 * `rewards_provider.dart` + `rewards_screen.dart`: the picked child's catalogue
 * and the family-wide inbox, read together on open. Each write re-reads only the
 * list the server just changed, and each section keeps its own failure text
 * because Flutter answers a failed read with two separate error cards.
 */
@Injectable({ providedIn: 'root' })
export class ParentRewardsStore {
  private readonly repository = inject(ParentRewardsRepository);
  private readonly family = inject(ActiveChildStore);
  private readonly i18n = inject(I18nService);

  readonly rewards = signal<readonly ParentReward[]>([]);
  readonly requests = signal<readonly RewardRequest[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly listError = signal<string | null>(null);
  readonly inboxError = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  /** The one place a refused add / delete / decide becomes visible. */
  readonly actionError = signal<string | null>(null);

  async load(): Promise<void> {
    this.loading.set(true);
    await Promise.all([this.readCatalogue(), this.readInbox()]);
    this.loading.set(false);
  }

  /** `RewardsActions.add` — a landed reward toasts and re-reads the catalogue. */
  async add(values: NewReward): Promise<boolean> {
    const ok = await this.writeThen(this.repository.add(values, this.family.activeId()), () =>
      this.readCatalogue(),
    );
    if (ok) this.notice.set(this.i18n.t(LocaleKeys.parentChildren.rewardAddedToast));
    return ok;
  }

  /** A delete is silent in Flutter: the row simply leaves the list. */
  async remove(rewardId: string): Promise<boolean> {
    return this.writeThen(this.repository.remove(rewardId), () => this.readCatalogue());
  }

  /** `RewardsActions.decide`: the answered request drops out of the waiting list. */
  async decide(requestId: string, approve: boolean): Promise<boolean> {
    return this.writeThen(this.repository.decide(requestId, approve), () => this.readInbox());
  }

  private async readCatalogue(): Promise<void> {
    const result = await this.repository.list(this.family.activeId());
    if (result.ok) this.rewards.set(visible(result.data, this.family.activeId()));
    this.listError.set(failureReason(result, this.i18n));
  }

  private async readInbox(): Promise<void> {
    const result = await this.repository.requests();
    if (result.ok) this.requests.set(result.data);
    this.inboxError.set(failureReason(result, this.i18n));
  }

  private async writeThen(
    request: Promise<ApiResult<unknown>>,
    after: () => Promise<void>,
  ): Promise<boolean> {
    const ok = await this.write(request);
    if (ok) await after();
    return ok;
  }

  /** One write at a time, so a double tap never sends the same verb twice. */
  private async write(request: Promise<ApiResult<unknown>>): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.notice.set(null);
    this.actionError.set(null);
    const result = await request;
    if (!result.ok) this.actionError.set(resolveMessage(result.error.message, this.i18n));
    this.busy.set(false);
    return result.ok;
  }
}

/** `rewardsProvider`: a reward with no child id belongs to the whole family. */
function visible(rows: readonly ParentReward[], childId: string | null): ParentReward[] {
  if (!childId) return [...rows];
  return rows.filter((reward) => reward.childId === null || reward.childId === childId);
}
