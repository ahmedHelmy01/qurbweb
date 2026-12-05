import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { ApiResult } from '../../../core/network/api-result';
import { callApi } from '../../../core/network/call-api';
import { parseAchievements, parseRewards } from './child-reward.parsers';
import { AchievementsSummary, ChildReward } from './child.models';
import { ChildRemote } from './child.remote';

/**
 * The child's badge and reward reads. A request is one POST with an empty body —
 * the reward id is in the path — and the cancel is the same verb on the request,
 * so the child never sends a payload the server would have to trust.
 */
@Injectable({ providedIn: 'root' })
export class RewardsRepository {
  private readonly remote = inject(ChildRemote);

  achievements(): Promise<ApiResult<AchievementsSummary>> {
    return callApi(
      this.remote.achievements(),
      parseAchievements,
      LocaleKeys.childApp.errAchievementsLoad,
    );
  }

  rewards(): Promise<ApiResult<ChildReward[]>> {
    return callApi(this.remote.rewards(), parseRewards, LocaleKeys.childApp.errRewardsLoad);
  }

  request(rewardId: string): Promise<ApiResult<ChildReward>> {
    return callApi(
      this.remote.requestReward(rewardId),
      (payload) => parseRewards({ data: [payload] })[0] ?? null,
      LocaleKeys.childApp.errRewardRequest,
    );
  }

  cancel(requestId: string): Promise<ApiResult<boolean>> {
    return callApi(
      this.remote.cancelRewardRequest(requestId),
      () => true,
      LocaleKeys.childApp.errRewardRequest,
    );
  }
}
