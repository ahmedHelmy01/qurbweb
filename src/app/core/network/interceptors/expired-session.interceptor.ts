import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { SessionStore } from '../../session/session-store';
import { authEndpoints } from '../endpoints/qurb-auth.endpoints';

/** Requests that may legitimately answer 401 without an expired session. */
const isCredentialCall = (url: string): boolean =>
  Object.values(authEndpoints).some((path) => url.endsWith(path));

/**
 * Tokens have no expiry timer (`B-03` / `X-01`); a 401 on an authenticated call
 * means the session or device binding was revoked (`UNAUTHENTICATED`,
 * `DEVICE_MISMATCH`, `DEVICE_REVOKED`, `DEVICE_HEADER_MISSING`). Clear the local
 * session and send the user straight to the matching login / redeem-code screen.
 */
export const expiredSessionInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionStore);
  const router = inject(Router);
  const hadToken = req.headers.has('Authorization');

  return next(req).pipe(
    catchError((error: unknown) => {
      const failed = error as HttpErrorResponse;
      if (hadToken && failed.status === 401 && !isCredentialCall(req.url)) {
        const role = session.role();
        session.clear();
        void router.navigateByUrl(role === 'child' ? '/child/login' : '/parent/login');
      }
      return throwError(() => error);
    }),
  );
};
