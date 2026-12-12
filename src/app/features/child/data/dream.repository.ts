import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { ApiResult } from '../../../core/network/api-result';
import { callApi } from '../../../core/network/call-api';
import { parseActiveDream, parseDreamTemplates } from '../../shared/dream/dream.parsers';
import { ChildDream } from '../../shared/dream/dream.models';
import { ChildRemote } from './child.remote';

/**
 * `child_dream_*` providers: the catalogue, the child's own dream and the single
 * POST that sets it. `child_future_screen.dart` states it plainly — the server
 * owns the dream, so nothing here falls back to a local preset list.
 */
@Injectable({ providedIn: 'root' })
export class DreamRepository {
  private readonly remote = inject(ChildRemote);

  templates(): Promise<ApiResult<ChildDream[]>> {
    return callApi(
      this.remote.dreamTemplates(),
      parseDreamTemplates,
      LocaleKeys.childApp.errDreamsLoad,
    );
  }

  active(): Promise<ApiResult<ChildDream | null>> {
    return callApi(this.remote.activeDream(), parseActiveDream, LocaleKeys.childApp.errDreamLoad);
  }

  /** `POST /child/dream {dream_template_id}` — picking and changing are the same call. */
  select(dreamId: string): Promise<ApiResult<ChildDream | null>> {
    return callApi(
      this.remote.selectDream(dreamId),
      parseActiveDream,
      LocaleKeys.childApp.errDreamSelect,
    );
  }

  /** `POST /child/dream {custom_title, custom_icon}` — stores a child-authored dream. */
  selectCustom(title: string, icon = '🌟'): Promise<ApiResult<ChildDream | null>> {
    return callApi(
      this.remote.selectCustomDream(title, icon),
      parseActiveDream,
      LocaleKeys.childApp.errDreamSelect,
    );
  }
}
