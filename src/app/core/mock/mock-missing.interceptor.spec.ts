import { HttpErrorResponse, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, firstValueFrom, of, throwError } from 'rxjs';
import { QURB_CONFIG, defaultQurbConfig } from '../config/qurb-config';
import { childEndpoints } from '../network/endpoints/shared.endpoints';
import { MockFallbackStore } from './mock-fallback.store';
import { mockMissingEndpointsInterceptor } from './mock-missing.interceptor';

/**
 * The fallback only exists for routes the live server still 404s, and it must
 * never mask any other failure. These tests hand the interceptor the upstream
 * answer directly, so the rule under test is the status, not the network.
 */
describe('missing-endpoint fallback', () => {
  let store: MockFallbackStore;

  const run = (
    req: HttpRequest<unknown>,
    upstream: () => Observable<HttpEvent<unknown>>,
  ): Promise<HttpEvent<unknown>> =>
    TestBed.runInInjectionContext(() =>
      firstValueFrom(mockMissingEndpointsInterceptor(req, upstream)),
    );

  const missing =
    (status: number): (() => Observable<HttpEvent<unknown>>) =>
    () =>
      throwError(() => new HttpErrorResponse({ status, url: 'api/v1' }));

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: QURB_CONFIG,
          useValue: { ...defaultQurbConfig, mockMissingEndpoints: true },
        },
      ],
    });
    store = TestBed.inject(MockFallbackStore);
  });

  it('passes through GET child/location-requests even on 404 now that the server owns it', async () => {
    const req = new HttpRequest('GET', `https://qurb.test/${childEndpoints.locationRequests}`);

    await expect(run(req, missing(404))).rejects.toMatchObject({ status: 404 });
    expect(store.used()).toEqual([]);
  });

  it('answers the location publish with a marked simulated payload on 404', async () => {
    const req = new HttpRequest('POST', `https://qurb.test/${childEndpoints.updateLocation}`, {});

    const answer = await run(req, missing(404));

    expect((answer as HttpResponse<unknown>).body).toMatchObject({
      data: { simulated: true },
    });
    expect(store.used()).toEqual(['نشر موقع الابن']);
  });

  it('leaves a working response untouched and records nothing', async () => {
    const req = new HttpRequest('POST', `https://qurb.test/${childEndpoints.updateLocation}`, {});
    const upstream = new HttpResponse({ status: 201, body: { data: { recorded_at: 'now' } } });

    const answer = await run(req, () => of(upstream));

    expect(answer).toBe(upstream);
    expect(store.used()).toEqual([]);
  });

  it('never hides a failure that is not a 404', async () => {
    const req = new HttpRequest('POST', `https://qurb.test/${childEndpoints.updateLocation}`, {});

    await expect(run(req, missing(500))).rejects.toMatchObject({ status: 500 });
    expect(store.used()).toEqual([]);
  });

  it('does not touch a 404 when the fallback is switched off', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: QURB_CONFIG, useValue: { ...defaultQurbConfig, mockMissingEndpoints: false } },
      ],
    });
    store = TestBed.inject(MockFallbackStore);
    const req = new HttpRequest('POST', `https://qurb.test/${childEndpoints.updateLocation}`, {});

    await expect(run(req, missing(404))).rejects.toMatchObject({ status: 404 });
    expect(store.used()).toEqual([]);
  });
});
