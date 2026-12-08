import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/network/api.service';
import { parentEndpoints } from '../../../core/network/endpoints/parent.endpoints';

/** `parent_remote.dart` parity: one method per `api/v1` call, raw payloads out. */
@Injectable({ providedIn: 'root' })
export class ParentRemote {
  private readonly api = inject(ApiService);

  children(): Observable<unknown> {
    return this.api.mapData<unknown[]>(parentEndpoints.children);
  }

  dashboard(): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.dashboard);
  }

  /** `GET /children/{id}` — the record behind one child. */
  childDetails(childId: string): Observable<unknown> {
    return this.api.get(parentEndpoints.childDetails(childId));
  }

  /** `ChildrenRemote.inviteCode`: the answer arrives wrapped, so it stays raw. */
  inviteCode(childId: string): Observable<unknown> {
    return this.api.get(parentEndpoints.childInviteCode(childId));
  }

  regenerateInviteCode(childId: string): Observable<unknown> {
    return this.api.post(parentEndpoints.regenerateInviteCode(childId));
  }

  /** `POST /children` — the code the server hands back here may never be readable again. */
  addChild(body: Record<string, unknown>): Observable<unknown> {
    return this.api.post(parentEndpoints.children, body);
  }

  /** `PATCH /children/{id}` — updates name, stage, gender, or birth date. */
  updateChild(childId: string, body: Record<string, unknown>): Observable<unknown> {
    return this.api.patch(parentEndpoints.childDetails(childId), body);
  }

  /** `DELETE /children/{id}` — removes the child from the family. */
  removeChild(childId: string): Observable<unknown> {
    return this.api.delete(parentEndpoints.childDetails(childId));
  }

  insights(): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.insights);
  }

  dismissInsight(id: string): Observable<unknown> {
    return this.api.post(parentEndpoints.dismissInsight(id));
  }

  applyInsight(id: string): Observable<unknown> {
    return this.api.post(parentEndpoints.applyInsight(id));
  }

  notifications(): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.notifications);
  }

  /** The live server answers `Allow: PUT` on both read routes, not POST. */
  markNotificationRead(id: string): Observable<unknown> {
    return this.api.put(parentEndpoints.markNotificationRead(id));
  }

  markAllNotificationsRead(): Observable<unknown> {
    return this.api.put(parentEndpoints.markAllNotificationsRead);
  }

  checklist(childId: string): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.childChecklist(childId));
  }

  tasks(childId: string): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.tasks, { child_id: childId });
  }

  removeTask(taskId: string): Observable<unknown> {
    return this.api.delete(parentEndpoints.task(taskId));
  }

  places(): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.places);
  }

  addPlace(body: Record<string, unknown>): Observable<unknown> {
    return this.api.post(parentEndpoints.places, body);
  }

  removePlace(id: string): Observable<unknown> {
    return this.api.delete(parentEndpoints.place(id));
  }

  coordinates(): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.familyCoordinates);
  }

  /** `GET /children/{id}/location` — last known position without waking child. */
  childLocation(childId: string): Observable<unknown> {
    return this.api.get(parentEndpoints.childLocation(childId));
  }

  crossings(childId: string): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.childCrossings(childId));
  }

  requestLocation(childId: string): Observable<unknown> {
    return this.api.post(parentEndpoints.requestChildLocation(childId));
  }

  requestStatus(requestId: string): Observable<unknown> {
    return this.api.get(parentEndpoints.locationRequestStatus(requestId));
  }

  hifzHistory(childId: string): Observable<unknown> {
    return this.api.get(parentEndpoints.hifzHistory(childId));
  }

  logHifz(childId: string, body: Record<string, unknown>): Observable<unknown> {
    return this.api.post(parentEndpoints.logHifzForChild(childId), body);
  }

  weeklyReport(): Observable<unknown> {
    return this.api.get(parentEndpoints.weeklyReport);
  }

  monthlyReport(): Observable<unknown> {
    return this.api.get(parentEndpoints.monthlyReport);
  }

  /** `ReportsRemote.childReport` — `?from=&to=` as `yyyy-MM-dd`, both optional. */
  childReport(childId: string, from: string, to: string): Observable<unknown> {
    return this.api.get(parentEndpoints.childReport(childId), { from, to });
  }

  devices(childId: string): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.childDevices(childId));
  }

  detachDevice(deviceId: string): Observable<unknown> {
    return this.api.delete(parentEndpoints.detachDevice(deviceId));
  }

  achievements(childId: string): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.childAchievements(childId));
  }

  /** `GET /children/{id}/dream` — the live route answers `Allow: GET,HEAD`, no write. */
  childDream(childId: string): Observable<unknown> {
    return this.api.get(parentEndpoints.childDream(childId));
  }

  familyMembers(): Observable<unknown> {
    return this.api.mapData<unknown>(parentEndpoints.familyMembers);
  }

  // ── Child wallet: the parent tops up, spends and adjusts the allowance ──
  wallet(childId: string): Observable<unknown> {
    return this.api.get(parentEndpoints.childWallet(childId));
  }

  /** `?month=yyyy-MM`; the backend falls back to the current month without it. */
  walletReport(childId: string, month: string): Observable<unknown> {
    return this.api.get(parentEndpoints.walletReport(childId), { month });
  }

  walletSpend(childId: string, body: Record<string, unknown>): Observable<unknown> {
    return this.api.post(parentEndpoints.spendWallet(childId), body);
  }

  /** `topup` and `adjust` are idempotent: one key per operation, body and header. */
  walletTopup(childId: string, body: Record<string, unknown>, key: string): Observable<unknown> {
    return this.api.post(parentEndpoints.chargeWallet(childId), body, { 'Idempotency-Key': key });
  }

  walletAdjust(childId: string, body: Record<string, unknown>, key: string): Observable<unknown> {
    return this.api.post(parentEndpoints.adjustWallet(childId), body, { 'Idempotency-Key': key });
  }

  updateWalletSettings(childId: string, body: Record<string, unknown>): Observable<unknown> {
    return this.api.put(parentEndpoints.walletSettings(childId), body);
  }

  // ── Family rewards: the parent owns the catalogue and decides the requests ──

  /** `?child_id=` narrows the catalogue to one child; without it the whole family. */
  rewards(childId: string | null): Observable<unknown> {
    return this.api.get(parentEndpoints.rewards, childId ? { child_id: childId } : undefined);
  }

  addReward(body: Record<string, unknown>): Observable<unknown> {
    return this.api.post(parentEndpoints.rewards, body);
  }

  rewardRequests(): Observable<unknown> {
    return this.api.get(parentEndpoints.rewardRequests);
  }

  /** The only verb the real API answers for a decision: `POST …/decide {status}`. */
  decideRewardRequest(requestId: string, approve: boolean): Observable<unknown> {
    return this.api.post(parentEndpoints.decideRewardRequest(requestId), {
      status: approve ? 'approved' : 'rejected',
    });
  }

  /** `DELETE /reward-requests/{id}` — cancels a pending reward request from the parent side. */
  cancelRewardRequest(requestId: string): Observable<unknown> {
    return this.api.delete(parentEndpoints.rewardRequest(requestId));
  }

  /**
   * `RewardsRemote.remove`. The live server answers `Allow: PATCH, DELETE` on
   * `api/v1/rewards/{id}`, so the four-verb ladder the Dart client climbs is
   * unnecessary here.
   */
  removeReward(id: string): Observable<unknown> {
    return this.api.delete(parentEndpoints.reward(id));
  }
}
