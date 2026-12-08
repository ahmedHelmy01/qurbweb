import { HttpErrorResponse, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { QurbSession } from '../../session/qurb-session';
import { SessionStore } from '../../session/session-store';
import { qurbHeadersFor } from './auth.interceptor';
import { expiredSessionInterceptor } from './expired-session.interceptor';

const session = (token: string): QurbSession => ({
  token,
  userId: 'p-1001',
  role: 'parent',
  name: 'أحمد مصطفى',
});

const unauthorized = (url: string): HttpErrorResponse =>
  new HttpErrorResponse({
    error: { message: 'غير مصرح لك، يرجى تسجيل الدخول', error_code: 'UNAUTHENTICATED' },
    status: 401,
    statusText: 'Unauthorized',
    url,
  });

/**
 * The chain in `app.config` runs `authInterceptor` first, so by the time this
 * interceptor sees a request the bearer header is already on it. Building the
 * request through `qurbHeadersFor` is what makes the test read like production.
 */
describe('expiredSessionInterceptor', () => {
  let sessions: SessionStore;

  const requestFor = (path: string, token?: string): HttpRequest<unknown> => {
    if (token) sessions.save(session(token));
    return qurbHeadersFor(
      new HttpRequest('GET', `https://qurb.gt4it.com/api/v1/${path}`),
      sessions,
      'ar',
    );
  };

  const run = async (req: HttpRequest<unknown>, failure: HttpErrorResponse): Promise<void> => {
    const next: HttpHandlerFn = () => throwError(() => failure);
    await firstValueFrom(
      TestBed.runInInjectionContext(() => expiredSessionInterceptor(req, next)),
    ).catch(() => undefined);
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    sessions = TestBed.inject(SessionStore);
  });

  it('drops the local session and navigates to login when an authenticated call answers 401', async () => {
    const nav = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    await run(requestFor('me', 'dead-token'), unauthorized('https://qurb.gt4it.com/api/v1/me'));

    expect(sessions.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('qurb.token')).toBeNull();
    expect(nav).toHaveBeenCalledWith('/parent/login');
  });

  it('sends a revoked child device straight to the child redeem-code screen on 401', async () => {
    const nav = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    sessions.save({ token: 'child-tok', userId: 'c-1', role: 'child' });
    const req = qurbHeadersFor(
      new HttpRequest('GET', 'https://qurb.gt4it.com/api/v1/child/profile'),
      sessions,
      'ar',
    );
    await run(
      req,
      new HttpErrorResponse({
        error: { error_code: 'DEVICE_REVOKED' },
        status: 401,
        url: req.url,
      }),
    );

    expect(sessions.isAuthenticated()).toBe(false);
    expect(nav).toHaveBeenCalledWith('/child/login');
  });

  it('keeps the session when the credentials themselves are wrong', async () => {
    sessions.save(session('still-valid'));
    const req = qurbHeadersFor(
      new HttpRequest('POST', 'https://qurb.gt4it.com/api/v1/auth/login', {}),
      sessions,
      'ar',
    );

    await run(req, unauthorized(req.url));

    expect(sessions.accessToken()).toBe('still-valid');
  });

  it('leaves a visitor alone — a 401 without a token clears nothing', async () => {
    const req = requestFor('me');

    await run(req, unauthorized(req.url));

    expect(sessions.isAuthenticated()).toBe(false);
  });

  it('does not treat a server outage as an expired session', async () => {
    const req = requestFor('me/devices', 'good-token');

    await run(req, new HttpErrorResponse({ status: 503, statusText: 'Unavailable', url: req.url }));

    expect(sessions.accessToken()).toBe('good-token');
  });
});
