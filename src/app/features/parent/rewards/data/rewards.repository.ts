import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../../core/i18n/locale-keys';
import { ApiResult } from '../../../../core/network/api-result';
import { callApi } from '../../../../core/network/call-api';
import { ParentReward, RewardRequest } from '../../data/parent.models';
import { ParentRemote } from '../../data/parent.remote';
import { parseReward, parseRewardRequests, parseRewards } from '../../data/parent-reward.parsers';

/** What the add-reward sheet collects: a name, and a price the parent may leave blank. */
export interface NewReward {
  readonly title: string;
  readonly cost: number | null;
  readonly description: string | null;
}

/**
 * `rewards_repository.dart` for the parent: the catalogue it owns and the inbox
 * it decides. A blank cost or note is left out of the body rather than sent as
 * zero, exactly like the Dart client — the server picks the default, not us.
 */
@Injectable({ providedIn: 'root' })
export class ParentRewardsRepository {
  private readonly remote = inject(ParentRemote);

  list(childId: string | null): Promise<ApiResult<ParentReward[]>> {
    return callApi(this.remote.rewards(childId), parseRewards, LocaleKeys.parentRewards.listError);
  }

  add(values: NewReward, childId: string | null): Promise<ApiResult<ParentReward | null>> {
    return callApi(
      this.remote.addReward(body(values, childId)),
      parseReward,
      LocaleKeys.parentRewards.addError,
    );
  }

  remove(id: string): Promise<ApiResult<boolean>> {
    return callApi(this.remote.removeReward(id), () => true, LocaleKeys.parentRewards.deleteError);
  }

  requests(): Promise<ApiResult<RewardRequest[]>> {
    return callApi(
      this.remote.rewardRequests(),
      parseRewardRequests,
      LocaleKeys.parentRewards.requestsError,
    );
  }

  decide(requestId: string, approve: boolean): Promise<ApiResult<boolean>> {
    return callApi(
      this.remote.decideRewardRequest(requestId, approve),
      () => true,
      LocaleKeys.parentRewards.decideError,
    );
  }
}

/** `RewardsRemote.add`: `title` always, the rest only when the parent filled it in. */
function body(values: NewReward, childId: string | null): Record<string, unknown> {
  return {
    title: values.title,
    ...(childId ? { child_id: childId } : {}),
    ...(values.cost === null ? {} : { cost_points: values.cost }),
    ...(values.description ? { description: values.description } : {}),
  };
}
