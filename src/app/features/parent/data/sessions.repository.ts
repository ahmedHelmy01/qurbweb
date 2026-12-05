import { Injectable, inject } from '@angular/core';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { callApi } from '../../../core/network/call-api';
import {
  parseProgressHistory,
  parseProgressOptions,
} from '../../child/data/child-progress.parsers';
import { SessionKind } from './sessions.copy';
import { SportSchedule, parseSchedules } from './sessions.parsers';
import { SessionsRemote } from './sessions.remote';

type Body = Record<string, unknown>;

export type { SessionKind };

/**
 * `sessions_repository.dart` parity: every call answers `ApiResult`, failures
 * carry the server message, and each fallback is the string the Flutter client
 * uses for that exact call. The history is read with the same parser the child's
 * own screens use, because `children/{id}/study/logs` and `child/study/logs`
 * answer with the same payload.
 */
@Injectable({ providedIn: 'root' })
export class SessionsRepository {
  private readonly remote = inject(SessionsRemote);

  subjects() {
    return callApi(
      this.remote.subjects(),
      parseProgressOptions,
      LocaleKeys.parentSessions.fetchSubjectsError,
    );
  }

  sportTypes() {
    return callApi(
      this.remote.sportTypes(),
      parseProgressOptions,
      LocaleKeys.parentSessions.fetchSportsError,
    );
  }

  /** The family catalogues are shared, so the parent adds to the same lists. */
  addOption(kind: SessionKind, name: string) {
    const source =
      kind === 'study' ? this.remote.addSubject(name) : this.remote.addSportType({ name });
    return callApi(source, () => ({ id: '', name, emoji: null }), ADD_ERROR[kind]);
  }

  history(kind: SessionKind, childId: string) {
    const source =
      kind === 'study' ? this.remote.studyHistory(childId) : this.remote.sportHistory(childId);
    return callApi(source, parseProgressHistory(kind), LOAD_ERROR[kind]);
  }

  log(kind: SessionKind, childId: string, body: Body) {
    const source =
      kind === 'study' ? this.remote.logStudy(childId, body) : this.remote.logSport(childId, body);
    return callApi(source, () => true, SAVE_ERROR[kind]);
  }

  schedules(dayLabel?: (token: string) => string) {
    return callApi(
      this.remote.schedules(),
      (payload) => parseSchedules(payload, dayLabel),
      LocaleKeys.parentSessions.fetchSportScheduleError,
    );
  }

  /** The created row when the server answers one, else the empty id the list read fills. */
  addSchedule(body: Body, dayLabel?: (token: string) => string) {
    return callApi(
      this.remote.addSchedule(body),
      (payload) => parseSchedules(payload, dayLabel)[0] ?? null,
      LocaleKeys.parentSessions.addSportScheduleError,
    );
  }

  removeSchedule(id: string) {
    return callApi(
      this.remote.removeSchedule(id),
      () => true,
      LocaleKeys.parentSessions.deleteSportScheduleError,
    );
  }
}

/** The Flutter client's own per-call error strings. */
const LOAD_ERROR: Record<SessionKind, LocaleKey> = {
  study: LocaleKeys.parentSessions.fetchStudyError,
  sport: LocaleKeys.parentSessions.fetchSportHistoryError,
};

const SAVE_ERROR: Record<SessionKind, LocaleKey> = {
  study: LocaleKeys.parentSessions.logStudyError,
  sport: LocaleKeys.parentSessions.logSportError,
};

const ADD_ERROR: Record<SessionKind, LocaleKey> = {
  study: LocaleKeys.childApp.errSubjectAdd,
  sport: LocaleKeys.childApp.errSportAdd,
};

export type { SportSchedule };
