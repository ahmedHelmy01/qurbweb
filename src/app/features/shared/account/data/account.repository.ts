import { Injectable, inject } from '@angular/core';
import { catchError, firstValueFrom, throwError } from 'rxjs';
import { ApiService } from '../../../../core/network/api.service';
import {
  childEndpoints,
  sharedEndpoints,
} from '../../../../core/network/endpoints/shared.endpoints';
import { ApiResult, apiFailure, apiSuccess } from '../../../../core/network/api-result';
import { callApi } from '../../../../core/network/call-api';
import { mapHttpError } from '../../../../core/network/error-mapper';
import { ApiErrorType, ApiException } from '../../../../core/network/api-exception';
import { QurbIdentity, parseIdentity } from '../../../../core/session/qurb-session';
import { SessionStore } from '../../../../core/session/session-store';
import { LocaleKeys } from '../../../../core/i18n/locale-keys';

/** The three fields `PUT api/v1/me` accepts — the same set the app's form sends. */
export interface ProfilePatch {
  name?: string;
  phone?: string;
  email?: string;
}

/** `shared_remote.dart` parity for the identity + health calls. */
@Injectable({ providedIn: 'root' })
export class AccountRepository {
  private readonly api = inject(ApiService);
  private readonly session = inject(SessionStore);

  async loadIdentity(role: 'parent' | 'child'): Promise<ApiResult<QurbIdentity>> {
    const path = role === 'child' ? childEndpoints.profile : sharedEndpoints.profile;
    try {
      const payload = await firstValueFrom(
        this.api.get<unknown>(path).pipe(
          catchError((error: unknown) => {
            const response = error as Parameters<typeof mapHttpError>[0];
            throw mapHttpError(response);
          }),
        ),
      );
      const identity = parseIdentity(payload);
      this.session.saveProfile(identity);
      return apiSuccess(identity);
    } catch (error) {
      return apiFailure(
        error instanceof ApiException
          ? error
          : new ApiException({ message: LocaleKeys.account.loadError, type: ApiErrorType.network }),
      );
    }
  }

  /**
   * `PUT api/v1/me`, then the `GET me` re-read Flutter does by invalidating
   * `profileProvider` after a save (`shared_remote_provider.dart:97`). Merging the
   * echo instead would resurrect a field the owner just cleared, because a parser
   * cannot tell "the server sent null" from "the server sent nothing".
   */
  async updateProfile(patch: ProfilePatch): Promise<ApiResult<QurbIdentity>> {
    const saved = await callApi(
      this.api.put(sharedEndpoints.profile, patch),
      parseIdentity,
      LocaleKeys.parentSettingsExtra.errSaveProfile,
    );
    if (!saved.ok) return saved;

    const reread = await this.loadIdentity('parent');
    return reread.ok ? reread : saved;
  }

  /** Splash uses this to tell "no internet" apart from "server down". */
  async health(): Promise<boolean> {
    try {
      const payload = await firstValueFrom(
        this.api.get<{ status?: string }>(sharedEndpoints.health),
      );
      return payload?.status === 'ok';
    } catch {
      return false;
    }
  }
}
