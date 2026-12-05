import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { SessionStore } from '../../session/session-store';
import { authEndpoints } from '../endpoints/qurb-auth.endpoints';

/** Requests that may legitimately answer 401 without an expired session. */
const isCredentialCall = (url: string): boolean =>
  Object.values(authEndpoints).some((path) => url.endsWith(path));

/**
 * A 401 on an authenticated call means the token died — drop the local session
 * so guards send the user to login instead of looping on a dead token.
 */
export const expiredSessionInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionStore);
  const hadToken = req.headers.has('Authorization');

  return next(req).pipe(
    catchError((error: unknown) => {
      const failed = error as HttpErrorResponse;
      if (hadToken && failed.status === 401 && !isCredentialCall(req.url)) {
        session.clear();
      }
      return throwError(() => error);
    }),
  );
};
