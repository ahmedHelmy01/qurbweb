import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, of, throwError } from 'rxjs';
import { QURB_CONFIG } from '../config/qurb-config';
import { childEndpoints } from '../network/endpoints/shared.endpoints';
import { MockFallbackStore } from './mock-fallback.store';

interface MissingRoute {
  method: string;
  path: string;
  label: string;
  answer: () => unknown;
}

/**
 * Only routes the live backend answers 404 for — nothing else. The call still
 * goes to the server first, so the day the backend ships the route the real
 * response wins and this fallback stays silent. Every simulated answer is
 * recorded for the on-screen banner.
 */
const MISSING_ROUTES: readonly MissingRoute[] = [
  {
    method: 'POST',
    path: childEndpoints.updateLocation,
    label: 'نشر موقع الابن',
    answer: () => ({ data: { simulated: true, at: new Date().toISOString() } }),
  },
];

export const mockMissingEndpointsInterceptor: HttpInterceptorFn = (req, next) => {
  const config = inject(QURB_CONFIG);
  const fallback = inject(MockFallbackStore);
  const route = config.mockMissingEndpoints ? match(req) : undefined;
  if (!route) return next(req);

  return next(req).pipe(
    catchError((error: unknown): Observable<HttpEvent<unknown>> => {
      if ((error as HttpErrorResponse).status !== 404) return throwError(() => error);
      fallback.record(route.label);
      return of(new HttpResponse({ status: 200, body: route.answer() }));
    }),
  );
};

function match(req: HttpRequest<unknown>): MissingRoute | undefined {
  const path = `api/v1/${(req.url.split('api/v1/')[1] ?? '').split('?')[0]}`;
  return MISSING_ROUTES.find((route) => route.method === req.method && route.path === path);
}
