import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { QURB_CONFIG, defaultQurbConfig } from '../../../../core/config/qurb-config';
import { SessionStore } from '../../../../core/session/session-store';
import { ChatRemote } from './chat.remote';

/**
 * The live family route validates a field named `body`; posting the text as
 * `message` answers 422 "حقل نص الرسالة مطلوب". These cases pin the wire body.
 */
describe('ChatRemote send body', () => {
  let remote: ChatRemote;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: QURB_CONFIG, useValue: defaultQurbConfig },
      ],
    });
    remote = TestBed.inject(ChatRemote);
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(SessionStore).save({ token: 't', userId: '1', role: 'parent' });
  });

  afterEach(() => http.verify());

  it('sends the text as `body` on the parent route', () => {
    remote.send('وصلت').subscribe();

    const request = http.expectOne('https://qurb.gt4it.com/api/v1/family/messages');
    expect(request.request.body).toEqual({ body: 'وصلت' });
    request.flush({ family_message: { id: 1, body: 'وصلت' } });
  });

  it('uses the same body on the child route', () => {
    TestBed.inject(SessionStore).save({ token: 't', userId: '2', role: 'child' });

    remote.send('تمام').subscribe();

    const request = http.expectOne('https://qurb.gt4it.com/api/v1/child/messages');
    expect(request.request.body).toEqual({ body: 'تمام' });
    request.flush({ message: { id: 2, body: 'تمام' } });
  });
});
