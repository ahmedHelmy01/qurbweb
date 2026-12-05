import { Injectable } from '@angular/core';
import { I18nService } from '../i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../i18n/locale-keys';

export interface GeoFix {
  readonly latitude: number;
  readonly longitude: number;
}

/** Why the browser could not hand over a position — each maps to its own copy. */
export type GeoFailure = 'unsupported' | 'denied' | 'unavailable' | 'timeout';

export type GeoResult =
  { readonly ok: true; readonly fix: GeoFix } | { readonly ok: false; readonly reason: GeoFailure };

/**
 * `LocationService.getCurrentLocation()`: one reading of the device position,
 * never a watch. The web twin of the Flutter permission dialog is the browser's
 * own prompt, so a denial is reported instead of retried.
 */
@Injectable({ providedIn: 'root' })
export class BrowserLocation {
  async current(): Promise<GeoResult> {
    const geolocation = typeof navigator === 'undefined' ? undefined : navigator.geolocation;
    if (!geolocation) return { ok: false, reason: 'unsupported' };

    return new Promise((resolve) => {
      geolocation.getCurrentPosition(
        (position) =>
          resolve({
            ok: true,
            fix: { latitude: position.coords.latitude, longitude: position.coords.longitude },
          }),
        (error) => resolve({ ok: false, reason: reason(error.code) }),
        { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
      );
    });
  }
}

const reason = (code: number): GeoFailure =>
  code === 1 ? 'denied' : code === 3 ? 'timeout' : 'unavailable';

/** Each browser failure has its own copy in the Flutter app. */
const FAILURE_KEYS: Record<GeoFailure, LocaleKey> = {
  denied: LocaleKeys.childApp.locPermissionNeeded,
  unavailable: LocaleKeys.childApp.locServiceDisabled,
  timeout: LocaleKeys.childApp.locCannotDetect,
  unsupported: LocaleKeys.childApp.locCannotDetect,
};

export function geoFailureMessage(failure: GeoFailure, i18n: I18nService): string {
  return i18n.t(FAILURE_KEYS[failure]);
}

/** `HomeAddress.distanceMeters`: the straight-line distance between two fixes. */
export function distanceMeters(a: GeoFix, b: GeoFix): number {
  const toRad = (degrees: number): number => (degrees * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
