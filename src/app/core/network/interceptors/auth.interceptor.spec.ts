import { HttpHandlerFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { I18nService } from '../../i18n/i18n.service';
import { QurbSession } from '../../session/qurb-session';
import { SessionStore } from '../../session/session-store';
import { authInterceptor, qurbHeadersFor } from './auth.interceptor';

const parentSession = (token: string): QurbSession => ({
  token,
  userId: 'p-1001',
  role: 'parent',
  name: 'أحمد مصطفى',
  email: 'parent@qurb.test',
});

const childSession = (token: string): QurbSession => ({
  token,
  userId: 'c-2001',
  role: 'child',
  name: 'يوسف أحمد',
});

const loginRequest = (): HttpRequest<unknown> =>
  new HttpRequest('POST', 'https://qurb.gt4it.com/api/v1/auth/login', {
    email: 'parent@qurb.test',
    password: '123456',
  });

describe('qurbHeadersFor — the web twin of NetworkService._getHeaders', () => {
  let sessions: SessionStore;

  beforeEach(() => {
    localStorage.clear();
    sessions = TestBed.inject(SessionStore);
  });

  it('sends Accept and Accept-Language, and no Authorization while signed out', () => {
    const headers = qurbHeadersFor(loginRequest(), sessions, 'ar').headers;

    expect(headers.get('Accept')).toBe('application/json');
    expect(headers.get('Accept-Language')).toBe('ar');
    expect(headers.has('Authorization')).toBe(false);
    expect(headers.has('X-Device-Uid')).toBe(false);
  });

  it('attaches the bearer token and follows the language the UI is showing', () => {
    sessions.save(parentSession('tok-1'));

    const headers = qurbHeadersFor(loginRequest(), sessions, 'en').headers;
    expect(headers.get('Authorization')).toBe('Bearer tok-1');
    expect(headers.get('Accept-Language')).toBe('en');
  });

  it('sends X-Device-Uid for the role that is signed in', () => {
    const deviceId = sessions.ensureDeviceId('child');
    sessions.save(childSession('tok-2'));

    expect(qurbHeadersFor(loginRequest(), sessions, 'ar').headers.get('X-Device-Uid')).toBe(
      deviceId,
    );
    // Relinking must reuse it — the server binds the device to the first uid it sees.
    expect(sessions.ensureDeviceId('child')).toBe(deviceId);
  });

  it('never lets a child binding ride along on a parent session', () => {
    // One browser serves both flavors: the Flutter apps each had their own storage.
    sessions.ensureDeviceId('child');
    sessions.save(parentSession('tok-1'));

    expect(qurbHeadersFor(loginRequest(), sessions, 'ar').headers.has('X-Device-Uid')).toBe(false);
    expect(sessions.readDeviceId('parent')).toBeNull();
  });

  it('drops the token and both device bindings on logout', () => {
    sessions.save(parentSession('tok-1'));
    sessions.ensureDeviceId('parent');
    sessions.ensureDeviceId('child');
    sessions.clear();

    const headers = qurbHeadersFor(loginRequest(), sessions, 'ar').headers;
    expect(headers.has('Authorization')).toBe(false);
    expect(headers.has('X-Device-Uid')).toBe(false);
    expect(sessions.readDeviceId('parent')).toBeNull();
    expect(sessions.readDeviceId('child')).toBeNull();
  });

  it('reads the session and the active language from DI', async () => {
    sessions.save(parentSession('tok-9'));
    TestBed.inject(I18nService).setLang('en');

    let forwarded: HttpRequest<unknown> | undefined;
    const next: HttpHandlerFn = (req) => {
      forwarded = req;
      return of(new HttpResponse({ status: 200 }));
    };

    await firstValueFrom(
      TestBed.runInInjectionContext(() => authInterceptor(loginRequest(), next)),
    );

    expect(forwarded?.headers.get('Authorization')).toBe('Bearer tok-9');
    expect(forwarded?.headers.get('Accept-Language')).toBe('en');
  });
});
