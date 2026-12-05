import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { SessionStore } from '../../session/session-store';
import { I18nService } from '../../i18n/i18n.service';

/**
 * Same header set as `NetworkService._getHeaders`: bearer token, the active
 * locale for server-side messages, and the child device binding.
 */
export const qurbHeadersFor = (
  req: HttpRequest<unknown>,
  session: SessionStore,
  lang: string,
): HttpRequest<unknown> => {
  let headers = req.headers.set('Accept', 'application/json').set('Accept-Language', lang);

  const token = session.accessToken();
  if (token) headers = headers.set('Authorization', `Bearer ${token}`);

  // The child API rejects calls without it (header-missing / mismatch /
  // detached), so it is read for the role that is actually signed in — a parent
  // session never carries a child's binding, and an unlinked browser sends none.
  const role = session.role();
  const deviceId = role ? session.readDeviceId(role) : null;
  if (deviceId) headers = headers.set('X-Device-Uid', deviceId);

  return req.clone({ headers });
};

export const authInterceptor: HttpInterceptorFn = (req, next) =>
  next(qurbHeadersFor(req, inject(SessionStore), inject(I18nService).lang()));
