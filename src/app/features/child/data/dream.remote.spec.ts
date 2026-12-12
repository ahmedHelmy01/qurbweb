import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { QURB_CONFIG, defaultQurbConfig } from '../../../core/config/qurb-config';
import { SessionStore } from '../../../core/session/session-store';
import { parseActiveDream, parseDreamTemplates } from '../../shared/dream/dream.parsers';
import { ChildRemote } from './child.remote';

describe('ChildRemote dream selection and parsing', () => {
  let remote: ChildRemote;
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
    remote = TestBed.inject(ChildRemote);
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(SessionStore).save({ token: 't', userId: '2', role: 'child' });
  });

  afterEach(() => http.verify());

  it('sends dream_template_id as a number when selecting a template dream', () => {
    remote.selectDream('3').subscribe();

    const request = http.expectOne('https://qurb.gt4it.com/api/v1/child/dream');
    expect(request.request.body).toEqual({ dream_template_id: 3 });
    request.flush({ dream: { id: 3, title: 'رائد فضاء', icon_emoji: '🚀' } });
  });

  it('parses template and custom dream payloads', () => {
    const templates = parseDreamTemplates({
      templates: [
        { id: 1, title: 'طبيب', icon_emoji: '🩺', description: 'أساعد الناس' },
      ],
    });
    expect(templates).toEqual([
      { id: '1', title: 'طبيب', emoji: '🩺', description: 'أساعد الناس' },
    ]);

    const custom = parseActiveDream({
      dream: {
        custom_title: 'مخترع',
        custom_icon: '💡',
      },
    });
    expect(custom).toEqual({
      id: '',
      title: 'مخترع',
      emoji: '💡',
      description: null,
    });
  });
});
