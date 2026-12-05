import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../core/network/error-mapper';
import {
  BrowserLocation,
  GeoFix,
  distanceMeters,
  geoFailureMessage,
} from '../../../core/geo/browser-location';
import { ChildLocationRequest, ChildPlace } from './child.models';
import { ChildRepository } from './child.repository';

type Body = Record<string, unknown>;

/**
 * `child_location_screen.dart` + `ChildActions`: the pending parent requests,
 * the family places and the two writes that answer them. The server is the only
 * record of a share — nothing is shown as sent before `POST /child/location/update`
 * lands.
 */
@Injectable({ providedIn: 'root' })
export class ChildLocationStore {
  private readonly repository = inject(ChildRepository);
  private readonly browser = inject(BrowserLocation);
  private readonly i18n = inject(I18nService);

  readonly places = signal<readonly ChildPlace[]>([]);
  readonly requests = signal<readonly ChildLocationRequest[]>([]);
  readonly loading = signal(false);
  readonly placesLoaded = signal(false);
  readonly error = signal<string | null>(null);
  readonly cheer = signal<string | null>(null);
  readonly busyShare = signal(false);
  readonly busyAnswer = signal<string | null>(null);
  /** The last fix the browser handed over, kept so the home card can compare. */
  readonly lastFix = signal<GeoFix | null>(null);

  /** The `isHome` row, else the first place that actually carries coordinates. */
  readonly home = computed(() => {
    const list = this.places();
    return (
      list.find((place) => place.isHome && place.lat !== null) ??
      list.find((place) => place.lat !== null) ??
      null
    );
  });

  /**
   * Meters from the fix the child just sent to the saved home. The Flutter card
   * compares the stored home row to itself, which always reads «في البيت»; on
   * the web the only honest second point is the last share.
   */
  readonly distanceFromHome = computed(() => {
    const home = this.home();
    const fix = this.lastFix();
    if (home === null || home.lat === null || home.lng === null || fix === null) return null;
    return distanceMeters(fix, { latitude: home.lat, longitude: home.lng });
  });

  private inflight: Promise<void> | null = null;

  load(force = false): Promise<void> {
    if (!force && this.inflight) return this.inflight;
    if (!force && this.placesLoaded()) return Promise.resolve();
    const request = this.fetch().finally(() => {
      if (this.inflight === request) this.inflight = null;
    });
    this.inflight = request;
    return request;
  }

  async refresh(): Promise<void> {
    await this.fetch();
  }

  /** «شارك الآن» — a fix from the browser, then one POST. No request id. */
  async shareNow(): Promise<void> {
    if (this.busyShare()) return;
    this.busyShare.set(true);
    this.cheer.set(null);
    const fix = await this.position();
    if (fix === null) {
      this.busyShare.set(false);
      return;
    }
    const result = await this.repository.shareLocation(this.body(fix));
    this.busyShare.set(false);
    if (!result.ok) {
      this.fail(result.error.message, LocaleKeys.childApp.errLocationSend);
      return;
    }
    this.cheer.set(this.i18n.t(LocaleKeys.childApp.locSharedOk));
    await this.fetch();
  }

  /**
   * Answers a parent: ack, publish the position with the request id, then
   * resolve the request. The last call is best-effort — the fix is already
   * stored, so a missing respond endpoint must not fail the share.
   */
  async answer(requestId: string): Promise<void> {
    if (this.busyAnswer() !== null) return;
    this.busyAnswer.set(requestId);
    this.cheer.set(null);
    const fix = await this.position();
    if (fix === null) {
      this.busyAnswer.set(null);
      return;
    }

    const ack = await this.repository.ackLocationRequest(requestId);
    if (!ack.ok) {
      this.busyAnswer.set(null);
      this.fail(ack.error.message, LocaleKeys.childApp.errRequestAck);
      return;
    }
    const sent = await this.repository.shareLocation(this.body(fix, requestId));
    this.busyAnswer.set(null);
    if (!sent.ok) {
      this.fail(sent.error.message, LocaleKeys.childApp.errLocationSend);
      return;
    }
    void this.repository.respondLocationRequest(requestId, {
      lat: fix.latitude,
      lng: fix.longitude,
      source: 'app',
    });
    this.cheer.set(this.i18n.t(LocaleKeys.childApp.locSentOk));
    await this.fetch();
  }

  /** The fix or null, with the reason already translated into `error()`. */
  private async position(): Promise<GeoFix | null> {
    const result = await this.browser.current();
    if (!result.ok) {
      this.error.set(geoFailureMessage(result.reason, this.i18n));
      return null;
    }
    this.lastFix.set(result.fix);
    return result.fix;
  }

  private body(fix: GeoFix, requestId?: string): Body {
    return {
      latitude: fix.latitude,
      longitude: fix.longitude,
      source: 'app',
      ...(requestId ? { location_request_id: requestId } : {}),
    };
  }

  private async fetch(): Promise<void> {
    this.loading.set(true);
    const [places, requests] = await Promise.all([
      this.repository.places(),
      this.repository.locationRequests(),
    ]);
    if (places.ok) {
      this.places.set(places.data);
      this.placesLoaded.set(true);
      this.error.set(null);
    } else {
      this.fail(places.error.message, LocaleKeys.childApp.errPlacesLoad);
    }
    if (requests.ok) this.requests.set(requests.data);
    else this.fail(requests.error.message, LocaleKeys.childApp.errLocationRequests);
    this.loading.set(false);
  }

  private fail(message: string | null, fallback: LocaleKey): void {
    this.error.set(resolveMessage(message || this.i18n.t(fallback), this.i18n));
  }
}
