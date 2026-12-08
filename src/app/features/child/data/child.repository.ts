import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { callApi } from '../../../core/network/call-api';
import { ApiResult, apiSuccess } from '../../../core/network/api-result';
import { ApiException, ApiErrorType } from '../../../core/network/api-exception';
import { opt, root } from '../../../core/network/json';
import { ChildRemote } from './child.remote';
import { ServerOp } from './child-outbox';
import { parseSyncBatch } from './child-sync.parsers';
import { ProgressKind, parseProgressHistory, parseProgressOptions } from './child-progress.parsers';
import { ProgressOption } from './child.models';
import { parseWallet, parseWalletReport } from '../../shared/wallet/wallet.parsers';
import {
  parseChecklist,
  parseChildNotifications,
  parseLocationRequests,
  parsePlaces,
  parseProfile,
} from './child.parsers';

type Body = Record<string, unknown>;

/**
 * `child_repository.dart` parity: every call answers `ApiResult`, failures carry
 * the server message, and each fallback is the string the Flutter client uses
 * for that exact call.
 */
@Injectable({ providedIn: 'root' })
export class ChildRepository {
  private readonly remote = inject(ChildRemote);

  profile() {
    return callApi(this.remote.profile(), parseProfile, LocaleKeys.childApp.errProfileLoad);
  }
  checklist() {
    return callApi(this.remote.checklist(), parseChecklist, LocaleKeys.childApp.errTasksLoad);
  }
  notifications() {
    return callApi(
      this.remote.notifications(),
      parseChildNotifications,
      LocaleKeys.childApp.errNotificationsLoad,
    );
  }
  places() {
    return callApi(this.remote.monitoredPlaces(), parsePlaces, LocaleKeys.childApp.errPlacesLoad);
  }
  markNotificationRead(id: string) {
    return callApi(
      this.remote.markNotificationRead(id),
      () => true,
      LocaleKeys.childApp.errMarkRead,
    );
  }
  logPrayer(prayer: string) {
    return callApi(this.remote.logPrayer(prayer), () => true, LocaleKeys.childApp.errPrayerLog);
  }
  completeTask(instanceId: string) {
    return callApi(
      this.remote.completeTask(instanceId),
      () => true,
      LocaleKeys.childApp.errTaskComplete,
    );
  }
  ackLocationRequest(requestId: string) {
    return callApi(
      this.remote.ackLocationRequest(requestId),
      () => true,
      LocaleKeys.childApp.errRequestAck,
    );
  }
  shareLocation(body: Body) {
    return callApi(
      this.remote.updateLocation(body),
      (payload) => {
        const holder = root(payload);
        return {
          isHome: holder['is_home'] === true,
          placeName: opt(holder['place_name']),
        };
      },
      LocaleKeys.childApp.errLocationSend,
    );
  }
  respondLocationRequest(requestId: string, body: Body) {
    return callApi(
      this.remote.respondLocationRequest(requestId, body),
      () => true,
      LocaleKeys.childApp.errLocationSend,
    );
  }
  saveHomeAddress(body: Body) {
    return callApi(
      this.remote.saveHomeAddress(body),
      () => true,
      LocaleKeys.childApp.errAddressSave,
    );
  }
  reportCrossing(body: Body) {
    return callApi(
      this.remote.reportCrossing(body),
      () => true,
      LocaleKeys.childApp.errCrossingLog,
    );
  }

  // ── Progress: hifz / study / sport, one call shape over three endpoints ──
  progress(kind: ProgressKind) {
    const read: Record<ProgressKind, () => Observable<unknown>> = {
      hifz: () => this.remote.hifzHistory(),
      study: () => this.remote.studyHistory(),
      sport: () => this.remote.sportHistory(),
    };
    return callApi(read[kind](), parseProgressHistory(kind), LOAD_ERROR[kind]);
  }

  logProgress(kind: ProgressKind, body: Body) {
    const write: Record<ProgressKind, (payload: Body) => Observable<unknown>> = {
      hifz: (payload) => this.remote.logHifz(payload),
      study: (payload) => this.remote.logStudy(payload),
      sport: (payload) => this.remote.logSport(payload),
    };
    return callApi(write[kind](body), () => true, SAVE_ERROR[kind]);
  }

  /** Hifz has no option list — the child types the surah instead. */
  options(kind: ProgressKind) {
    if (kind === 'hifz') return Promise.resolve(apiSuccess<ProgressOption[]>([]));
    return callApi(
      kind === 'study' ? this.remote.subjects() : this.remote.sportTypes(),
      parseProgressOptions,
      kind === 'study' ? LocaleKeys.childApp.errSubjectsLoad : LocaleKeys.childApp.errSportsLoad,
    );
  }

  /** A subject or sport type the server does not know yet. */
  addOption(kind: 'study' | 'sport', name: string, emoji: string | null) {
    const source =
      kind === 'study'
        ? this.remote.addSubject(name)
        : this.remote.addSportType({ name, ...(emoji ? { emoji } : {}) });
    return callApi(source, () => ({ id: '', name, emoji }), ADD_ERROR[kind]);
  }

  /**
   * Older backends have no child read route and push requests over FCM only, so
   * a missing endpoint is an empty list here rather than an error banner.
   */
  async locationRequests(): Promise<ApiResult<ReturnType<typeof parseLocationRequests>>> {
    const result = await callApi(
      this.remote.locationRequests(),
      parseLocationRequests,
      LocaleKeys.childApp.errLocationRequests,
    );
    if (result.ok || !isMissingEndpoint(result.error)) return result;
    return apiSuccess([]);
  }

  // ── Allowance ──
  wallet() {
    return callApi(this.remote.wallet(), parseWallet, LocaleKeys.childApp.errWalletLoad);
  }

  logSpend(body: Body) {
    return callApi(this.remote.logSpend(body), parseWallet, LocaleKeys.childApp.errSpendLog);
  }

  walletReport(month: string) {
    return callApi(
      this.remote.walletReport(month),
      parseWalletReport,
      LocaleKeys.childApp.errAllowanceReport,
    );
  }

  /**
   * `POST /child/sync/batch {ops}` — the outbox's single trip. The body is the
   * outbox's own JSON (`{kind, payload, queued_at}` per op), the shape the Dart
   * client already stores locally.
   */
  syncBatch(ops: readonly ServerOp[]) {
    return callApi(
      this.remote.syncBatch({ ops }),
      parseSyncBatch,
      LocaleKeys.childOutbox.flushError,
    );
  }
}

const isMissingEndpoint = (error: ApiException): boolean =>
  error.type === ApiErrorType.notFound || error.statusCode === 405;

/** The Flutter client's own per-call error strings. */
const LOAD_ERROR: Record<ProgressKind, LocaleKey> = {
  hifz: LocaleKeys.childApp.errHifzLogLoad,
  study: LocaleKeys.childApp.errStudyLogLoad,
  sport: LocaleKeys.childApp.errSportHistoryLoad,
};

const SAVE_ERROR: Record<ProgressKind, LocaleKey> = {
  hifz: LocaleKeys.childApp.errHifzLogSave,
  study: LocaleKeys.childApp.errStudyLogSave,
  sport: LocaleKeys.childApp.errSportLogSave,
};

const ADD_ERROR: Record<'study' | 'sport', LocaleKey> = {
  study: LocaleKeys.childApp.errSubjectAdd,
  sport: LocaleKeys.childApp.errSportAdd,
};
