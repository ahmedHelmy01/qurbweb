import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/network/api.service';
import { parentEndpoints } from '../../../../core/network/endpoints/parent.endpoints';
import { sharedEndpoints } from '../../../../core/network/endpoints/shared.endpoints';

/**
 * `shared_remote.dart` parity for the `me/*` block. Every verb here is the one the
 * live server answers: `Allow: GET,HEAD,PUT` on settings, `Allow: PUT` on the
 * password route, `Allow: GET,HEAD` on the device and log reads.
 */
@Injectable({ providedIn: 'root' })
export class SecurityRemote {
  private readonly api = inject(ApiService);

  settings(): Observable<unknown> {
    return this.api.get(sharedEndpoints.settings);
  }

  /** `updateSettings` — a partial body, the way the Dart client pushes one switch. */
  saveSettings(body: Record<string, boolean>): Observable<unknown> {
    return this.api.put(sharedEndpoints.settings, body);
  }

  changePassword(body: Record<string, string>): Observable<unknown> {
    return this.api.put(sharedEndpoints.changePassword, body);
  }

  devices(): Observable<unknown> {
    return this.api.get(sharedEndpoints.devices);
  }

  /** `detachMyDevice` — the same `devices/{id}` DELETE the child tiles use. */
  detach(deviceId: string): Observable<unknown> {
    return this.api.delete(parentEndpoints.detachDevice(deviceId));
  }

  securityLog(): Observable<unknown> {
    return this.api.get(sharedEndpoints.securityLog);
  }
}
