import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { QURB_CONFIG } from '../config/qurb-config';

/**
 * Thin façade over HttpClient so every call goes through the same base URL and
 * the same `{ data }` unwrap rule, exactly like NetworkService does in Flutter.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(QURB_CONFIG);

  /** `api/v1/...` → `/api/v1/...` (when baseUrl is empty for proxy) or `https://qurb.gt4it.com/api/v1/...` */
  url(path: string): string {
    if (/^https?:\/\//.test(path)) return path;
    const base = (this.config.baseUrl || '').trim();
    if (!base) return `/${path.replace(/^\/+/, '')}`;
    return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
  }

  get<T>(path: string, query?: Record<string, string | number>): Observable<T> {
    return this.http.get<T>(this.url(path), { params: toParams(query) });
  }

  post<T>(path: string, body?: unknown, headers?: Record<string, string>): Observable<T> {
    return this.http.post<T>(this.url(path), body ?? {}, {
      ...(headers ? { headers: new HttpHeaders(headers) } : {}),
    });
  }

  put<T>(path: string, body?: unknown): Observable<T> {
    return this.http.put<T>(this.url(path), body ?? {});
  }

  patch<T>(path: string, body?: unknown): Observable<T> {
    return this.http.patch<T>(this.url(path), body ?? {});
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(this.url(path));
  }

  /**
   * Laravel resources answer either flat or `{ data: ... }`; callers get the
   * inner object when it exists, like `QurbSession.fromJson` does.
   */
  unwrapData<T>(payload: unknown): T {
    if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
      const data = (payload as Record<string, unknown>)['data'];
      if (data !== undefined) return data as T;
    }
    return payload as T;
  }

  mapData<T>(path: string, query?: Record<string, string | number>): Observable<T> {
    return this.get<unknown>(path, query).pipe(map((payload) => this.unwrapData<T>(payload)));
  }
}

function toParams(query?: Record<string, string | number>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    params = params.set(key, String(value));
  }
  return params;
}
