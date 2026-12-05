import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/network/api.service';
import { authEndpoints } from '../../../core/network/endpoints/qurb-auth.endpoints';

/** Thin wrapper over HttpClient — mirrors `qurb_auth_remote.dart`. */
@Injectable({ providedIn: 'root' })
export class AuthRemote {
  private readonly api = inject(ApiService);

  parentLogin(email: string, password: string, deviceId: string): Observable<unknown> {
    return this.api.post(
      authEndpoints.parentLogin,
      { email, password, device_uid: deviceId, platform: devicePlatform() },
      { 'X-Device-Uid': deviceId },
    );
  }

  parentRegister(
    name: string,
    email: string,
    password: string,
    deviceId: string,
  ): Observable<unknown> {
    return this.api.post(
      authEndpoints.parentRegister,
      { name, email, password, password_confirmation: password, device_uid: deviceId, platform: devicePlatform() },
      { 'X-Device-Uid': deviceId },
    );
  }

  /** Second parent accepts a co-parent invite code and creates their parent account. */
  joinAsSecondParent(
    inviteCode: string,
    name: string,
    email: string,
    password: string,
    deviceId: string,
  ): Observable<unknown> {
    return this.api.post(
      authEndpoints.coParentAccept,
      {
        code: inviteCode,
        name,
        email,
        password,
        password_confirmation: password,
        device_uid: deviceId,
        platform: devicePlatform(),
      },
      { 'X-Device-Uid': deviceId },
    );
  }

  /// Child links its device — body `code`, `device_uid`, `platform`.
  /// `child_login_screen.dart` mints the uid before the call, so the request the
  /// server sees carries it in the header as well as the body — the shared
  /// interceptor cannot, since no session exists for it to read a role from yet.
  linkDevice(inviteCode: string, deviceId: string): Observable<unknown> {
    return this.api.post(
      authEndpoints.redeemCode,
      { code: inviteCode, device_uid: deviceId, platform: devicePlatform() },
      { 'X-Device-Uid': deviceId },
    );
  }

  /** One logout endpoint for both apps — it revokes the calling token. */
  logout(): Observable<unknown> {
    return this.api.post(authEndpoints.parentLogout);
  }
}

/** The live auth endpoints now accept `web` alongside `android` and `ios`. */
function devicePlatform(): 'web' {
  return 'web';
}
