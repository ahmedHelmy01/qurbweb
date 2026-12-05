import { ComponentFixture, TestBed } from '@angular/core/testing';
import { I18nService } from '../core/i18n/i18n.service';
import { LocaleKeys } from '../core/i18n/locale-keys';
import { LedgerCopy, LedgerPort } from './ledger';
import { QLedgerLog } from './ledger-log';

/**
 * The live log endpoints validate the catalog id (`subject_id` /
 * `sport_type_id`), so the child's chips have to carry the id and the port has
 * to receive it. A name-only regression here is the 422 the device showed.
 */
const COPY: LedgerCopy = {
  title: LocaleKeys.childApp.studyTitle,
  question: LocaleKeys.childApp.studyHoursQuestion,
  picker: LocaleKeys.childApp.studyWhatSubject,
  today: LocaleKeys.childApp.studyTodayLabel,
  week: LocaleKeys.childApp.sportLastWeek,
  month: LocaleKeys.childApp.sportMonthTotal,
  recent: LocaleKeys.childApp.studyRecentTitle,
  empty: LocaleKeys.childApp.studyEmpty,
  saved: LocaleKeys.childApp.studyLogOk,
  saveBtn: LocaleKeys.childApp.studySaveBtn,
  nameHint: LocaleKeys.childApp.studyNameHint,
  rejected: LocaleKeys.childApp.studySelectFirst,
  addTitle: LocaleKeys.childApp.studyAddTitle,
  added: LocaleKeys.childApp.studySubjectAdded,
  fallback: LocaleKeys.childApp.studyDefaultEntry,
  streak: LocaleKeys.childApp.hifzStreakBadge,
};

class FakePort implements LedgerPort {
  options: LedgerPort['options'] = () => [
    { id: '7', name: 'رياضيات', emoji: null },
    { id: '', name: 'رسم', emoji: null },
  ];
  readonly logged: { amount: number; name: string; id: string }[] = [];

  copy = () => COPY;
  loading = () => false;
  busy = () => false;
  error = () => null;
  notice = () => null;
  rows = () => [];
  totals = () => ({ today: null, week: null, month: null, streak: null });
  amounts = () => [{ value: 60, label: 'ساعة' }];
  defaultAmount = () => '60';
  amount = (value: number) => `${value}`;
  rejectMessage = () => 'اختر المادة';
  async log(amount: number, name: string, id = ''): Promise<boolean> {
    this.logged.push({ amount, name, id });
    return true;
  }
  addOption = async () => true;
}

describe('QLedgerLog', () => {
  let fixture: ComponentFixture<QLedgerLog>;
  let element: HTMLElement;
  let port: FakePort;

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const chips = (): HTMLButtonElement[] => [
    ...element.querySelectorAll<HTMLButtonElement>('q-chip-select .chip'),
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [QLedgerLog] }).compileComponents();
    TestBed.inject(I18nService).setLang('ar');
    port = new FakePort();
    fixture = TestBed.createComponent(QLedgerLog);
    fixture.componentRef.setInput('port', port);
    element = fixture.nativeElement;
    await settle();
  });

  it('carries the catalog id on the subject chips and sends it on save', async () => {
    expect(chips()[0].textContent?.trim()).toBe('رياضيات');

    chips()[0].click();
    await settle();
    element.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await settle();

    expect(port.logged).toEqual([{ amount: 60, name: 'رياضيات', id: '7' }]);
  });

  it('falls back to the name for a row the server returned without an id', async () => {
    chips()[1].click();
    await settle();
    element.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await settle();

    expect(port.logged).toEqual([{ amount: 60, name: 'رسم', id: '' }]);
  });
});
