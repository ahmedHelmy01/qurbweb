import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/network/api.service';
import { sharedEndpoints } from '../../../../core/network/endpoints/shared.endpoints';

/**
 * The three support calls, verb-for-verb like the live server (probed 2026-11-05):
 * `app-config` answers 422 without `?platform=`, `faqs` is GET + HEAD behind auth,
 * `app/rating` is POST only.
 */
@Injectable({ providedIn: 'root' })
export class SupportRemote {
  private readonly api = inject(ApiService);

  /** The live route now accepts `web` alongside `android` and `ios`. */
  appConfig(): Observable<unknown> {
    return this.api.get(sharedEndpoints.appConfig, { platform: 'web' });
  }

  faqs(): Observable<unknown> {
    return this.api.get(sharedEndpoints.faqs);
  }

  rateApp(body: Record<string, unknown>): Observable<unknown> {
    return this.api.post(sharedEndpoints.rateApp, body);
  }

  /**
   * `shared_remote.dart:37` — today's prayer windows. The Dart provider accepts an
   * optional `date`; the web only ever shows today, so no query is sent.
   */
  prayerTimes(): Observable<unknown> {
    return this.api.get(sharedEndpoints.prayerTimes);
  }

  /** `GET /quran-surahs` — 114 surahs `{ number, name, ayah_count }`. */
  quranSurahs(): Observable<unknown> {
    return this.api.get(sharedEndpoints.quranSurahs);
  }
}
