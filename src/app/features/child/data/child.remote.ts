import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/network/api.service';
import { childEndpoints } from '../../../core/network/endpoints/shared.endpoints';

type Body = Record<string, unknown>;

/**
 * `child_remote.dart` + `child_hub_remote.dart` parity: one method per `api/v1`
 * call. The device binding (`X-Device-Uid`) and the bearer token are added by
 * the auth interceptor, so nothing here mentions them.
 */
@Injectable({ providedIn: 'root' })
export class ChildRemote {
  private readonly api = inject(ApiService);

  profile(): Observable<unknown> {
    return this.api.get(childEndpoints.profile);
  }

  checklist(): Observable<unknown> {
    return this.api.get(childEndpoints.checklist);
  }

  /** One-way: the server only ever records a prayer, never un-records it. */
  logPrayer(prayer: string): Observable<unknown> {
    return this.api.post(childEndpoints.logPrayer, { prayer });
  }

  completeTask(instanceId: string): Observable<unknown> {
    return this.api.post(childEndpoints.completeTask(instanceId));
  }

  notifications(): Observable<unknown> {
    return this.api.mapData<unknown>(childEndpoints.notifications);
  }

  /** The live server answers `Allow: PUT`, the same verb the parent read route uses. */
  markNotificationRead(id: string): Observable<unknown> {
    return this.api.put(childEndpoints.markNotificationRead(id));
  }

  monitoredPlaces(): Observable<unknown> {
    return this.api.get(childEndpoints.monitoredPlaces);
  }

  /** GET — the read path that finds a request when no push arrived. */
  locationRequests(): Observable<unknown> {
    return this.api.get(childEndpoints.locationRequests);
  }

  ackLocationRequest(requestId: string): Observable<unknown> {
    return this.api.post(childEndpoints.ackLocationRequest(requestId));
  }

  respondLocationRequest(requestId: string, body: Body): Observable<unknown> {
    return this.api.post(childEndpoints.respondLocationRequest(requestId), body);
  }

  updateLocation(body: Body): Observable<unknown> {
    return this.api.post(childEndpoints.updateLocation, body);
  }

  reportCrossing(body: Body): Observable<unknown> {
    return this.api.post(childEndpoints.reportCrossing, body);
  }

  saveHomeAddress(body: Body): Observable<unknown> {
    return this.api.post(childEndpoints.saveHomeAddress, body);
  }

  /** PATCH the bound device — the web stand-in for the FCM token registration. */
  updateDevice(body: Body): Observable<unknown> {
    return this.api.patch(childEndpoints.updateDevice, body);
  }

  // ── The three progress ledgers the child writes into itself ──
  hifzHistory(): Observable<unknown> {
    return this.api.get(childEndpoints.hifzHistory);
  }

  logHifz(body: Body): Observable<unknown> {
    return this.api.post(childEndpoints.logHifz, body);
  }

  studyHistory(): Observable<unknown> {
    return this.api.get(childEndpoints.studyHistory);
  }

  logStudy(body: Body): Observable<unknown> {
    return this.api.post(childEndpoints.logStudy, body);
  }

  sportHistory(): Observable<unknown> {
    return this.api.get(childEndpoints.sportHistory);
  }

  logSport(body: Body): Observable<unknown> {
    return this.api.post(childEndpoints.logSport, body);
  }

  subjects(): Observable<unknown> {
    return this.api.get(childEndpoints.subjects);
  }

  /** `POST /child/subjects {name}` — a subject the server does not know yet. */
  addSubject(name: string): Observable<unknown> {
    return this.api.post(childEndpoints.subjects, { name });
  }

  /** `PATCH /child/subjects/{id}` — renames a custom subject. */
  updateSubject(id: string, name: string): Observable<unknown> {
    return this.api.patch(childEndpoints.subject(id), { name });
  }

  /** `DELETE /child/subjects/{id}` — removes a custom subject. */
  removeSubject(id: string): Observable<unknown> {
    return this.api.delete(childEndpoints.subject(id));
  }

  sportTypes(): Observable<unknown> {
    return this.api.get(childEndpoints.sportTypes);
  }

  addSportType(body: Body): Observable<unknown> {
    return this.api.post(childEndpoints.sportTypes, body);
  }

  /** `PATCH /child/sport-types/{id}` — renames a custom sport type. */
  updateSportType(id: string, body: Body): Observable<unknown> {
    return this.api.patch(childEndpoints.sportType(id), body);
  }

  /** `DELETE /child/sport-types/{id}` — removes a custom sport type. */
  removeSportType(id: string): Observable<unknown> {
    return this.api.delete(childEndpoints.sportType(id));
  }

  // ── Allowance: the child reads its own wallet and logs its own spending ──
  wallet(): Observable<unknown> {
    return this.api.get(childEndpoints.wallet);
  }

  logSpend(body: Body): Observable<unknown> {
    return this.api.post(childEndpoints.logSpending, body);
  }

  /** `?month=yyyy-MM`; the server leaves it out and the backend uses this month. */
  walletReport(month: string): Observable<unknown> {
    return this.api.get(childEndpoints.walletReport, { month });
  }

  // ── Badges, rewards and the dream the child is chasing ──
  /** The scalars and the badge grid in one payload. */
  achievements(): Observable<unknown> {
    return this.api.get(childEndpoints.achievements);
  }

  rewards(): Observable<unknown> {
    return this.api.get(childEndpoints.rewards);
  }

  /** The body is an empty map — the reward id is the whole request. */
  requestReward(rewardId: string): Observable<unknown> {
    return this.api.post(childEndpoints.requestReward(rewardId), {});
  }

  /**
   * Cancelling is a DELETE on the request. The live server answers
   * `Allow: DELETE` on `api/v1/child/reward-requests/{id}` — the Dart client's
   * POST gets a 405 there.
   */
  cancelRewardRequest(requestId: string): Observable<unknown> {
    return this.api.delete(childEndpoints.cancelRewardRequest(requestId));
  }

  // ── The dream the child is chasing — the server owns it, no local preset ──
  /** A child who never picked one answers with an empty object, not a default. */
  activeDream(): Observable<unknown> {
    return this.api.get(childEndpoints.activeDream);
  }

  /** The catalogue every child picks from — one shelf for the whole app. */
  dreamTemplates(): Observable<unknown> {
    return this.api.get(childEndpoints.dreamTemplates);
  }

  /** Picking and changing are the same POST: `{dream_template_id}` onto the dream path. */
  selectDream(dreamId: string): Observable<unknown> {
    const id = /^\d+$/.test(dreamId) ? Number(dreamId) : dreamId;
    return this.api.post(childEndpoints.selectDream, { dream_template_id: id });
  }

  /** Custom dream via `POST /child/dream {custom_title, custom_icon}`. */
  selectCustomDream(title: string, icon = '🌟'): Observable<unknown> {
    return this.api.post(childEndpoints.selectDream, {
      custom_title: title,
      custom_icon: icon,
    });
  }

  /**
   * `POST /child/sync/batch` — the live route answers `Allow: POST` and nothing
   * else. One round trip for the logs the child wrote while it had no network.
   */
  syncBatch(body: Body): Observable<unknown> {
    return this.api.post(childEndpoints.offlineBatch, body);
  }
}
