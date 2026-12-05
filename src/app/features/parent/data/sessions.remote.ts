import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/network/api.service';
import { parentEndpoints } from '../../../core/network/endpoints/parent.endpoints';

type Body = Record<string, unknown>;

/**
 * `sessions_remote.dart` parity: the ledgers the parent writes on the child's
 * behalf, the two catalogues those writes are picked from, and the sport
 * schedule CRUD. Raw payloads out — the same parsers the child's ledgers use
 * read them, because the server answers both routes with the same shapes.
 */
@Injectable({ providedIn: 'root' })
export class SessionsRemote {
  private readonly api = inject(ApiService);

  // ── Catalogues ──

  subjects(): Observable<unknown> {
    return this.api.get(parentEndpoints.subjects);
  }

  sportTypes(): Observable<unknown> {
    return this.api.get(parentEndpoints.sportTypes);
  }

  /** A family-level catalogue entry the parent adds because the child needs it. */
  addSubject(name: string): Observable<unknown> {
    return this.api.post(parentEndpoints.subjects, { name });
  }

  addSportType(body: Body): Observable<unknown> {
    return this.api.post(parentEndpoints.sportTypes, body);
  }

  // ── Study, on behalf ──

  studyHistory(childId: string): Observable<unknown> {
    return this.api.get(parentEndpoints.childStudyHistory(childId));
  }

  logStudy(childId: string, body: Body): Observable<unknown> {
    return this.api.post(parentEndpoints.childStudy(childId), body);
  }

  // ── Sport, on behalf ──

  sportHistory(childId: string): Observable<unknown> {
    return this.api.get(parentEndpoints.childSportHistory(childId));
  }

  logSport(childId: string, body: Body): Observable<unknown> {
    return this.api.post(parentEndpoints.childSports(childId), body);
  }

  // ── Sport schedule ──

  schedules(): Observable<unknown> {
    return this.api.get(parentEndpoints.sportSchedules);
  }

  addSchedule(body: Body): Observable<unknown> {
    return this.api.post(parentEndpoints.sportSchedules, body);
  }

  removeSchedule(id: string): Observable<unknown> {
    return this.api.delete(parentEndpoints.sportSchedule(id));
  }
}
