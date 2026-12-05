import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, firstValueFrom, throwError } from 'rxjs';
import { AuthRemote } from './auth.remote';
import { QurbRole, QurbSession, parseQurbSession } from '../../../core/session/qurb-session';
import { SessionStore } from '../../../core/session/session-store';
import { ApiErrorType, ApiException } from '../../../core/network/api-exception';
import { mapHttpError } from '../../../core/network/error-mapper';
import { ApiResult, apiFailure, apiSuccess } from '../../../core/network/api-result';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';

/**
 * Mirrors `qurb_auth_repository.dart`: remote payload → `ApiResult`, and the
 * token plus every profile field are persisted once here so screens still read
 * them offline.
 *
 * FCM registration (`private_key`) has no web equivalent yet — Web Push needs a
 * service worker and a VAPID key, so it is deferred to the push phase.
 */
@Injectable({ providedIn: 'root' })
export class AuthRepository {
  private readonly remote = inject(AuthRemote);
  private readonly session = inject(SessionStore);

  parentLogin(email: string, password: string): Promise<ApiResult<QurbSession>> {
    // The server binds the session to a device at login — without this it
    // answers NO_DEVICE on every later device call (e.g. FCM registration).
    const deviceId = this.session.ensureDeviceId('parent');
    return this.signedIn(
      this.remote.parentLogin(email, password, deviceId),
      'parent',
      LocaleKeys.parentAuth.loginFailed,
    );
  }

  parentRegister(
    name: string,
    email: string,
    password: string,
  ): Promise<ApiResult<QurbSession>> {
    const deviceId = this.session.ensureDeviceId('parent');
    return this.signedIn(
      this.remote.parentRegister(name, email, password, deviceId),
      'parent',
      LocaleKeys.parentAuth.registerFailed,
    );
  }

  joinAsSecondParent(
    inviteCode: string,
    name: string,
    email: string,
    password: string,
  ): Promise<ApiResult<QurbSession>> {
    const deviceId = this.session.ensureDeviceId('parent');
    return this.signedIn(
      this.remote.joinAsSecondParent(inviteCode, name, email, password, deviceId),
      'parent',
      LocaleKeys.parentAuth.inviteCodeInvalid,
    );
  }

  linkChildDevice(inviteCode: string): Promise<ApiResult<QurbSession>> {
    const deviceId = this.session.ensureDeviceId('child');
    return this.signedIn(
      this.remote.linkDevice(inviteCode, deviceId),
      'child',
      LocaleKeys.parentAuth.linkDeviceFailed,
    );
  }

  /** Logout is best effort on the wire and always clears locally. */
  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.remote.logout());
    } catch {
      // The server answer never decides whether the local session is dropped.
    }
    this.session.clear();
  }

  private async signedIn(
    source: Observable<unknown>,
    role: QurbRole,
    fallback: LocaleKey,
  ): Promise<ApiResult<QurbSession>> {
    const request = source.pipe(
      catchError((error: unknown) =>
        throwError(() => (error instanceof ApiException ? error : toApiException(error, fallback))),
      ),
    );

    try {
      const session = parseQurbSession(await firstValueFrom(request), role);
      if (!session.token) {
        return apiFailure(
          new ApiException({ message: fallback, type: ApiErrorType.unknown }),
        );
      }
      this.session.save(session);
      return apiSuccess(session);
    } catch (error) {
      return apiFailure(toApiException(error, fallback));
    }
  }
}

function toApiException(error: unknown, fallback: LocaleKey): ApiException {
  if (error instanceof HttpErrorResponse) return mapHttpError(error);
  if (error instanceof ApiException) return error;
  return new ApiException({ message: fallback, type: ApiErrorType.unknown });
}
