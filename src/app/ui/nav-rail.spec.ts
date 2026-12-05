import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { I18nService } from '../core/i18n/i18n.service';
import { LocaleKeys } from '../core/i18n/locale-keys';
import { QNavRail, QRailItem } from './nav-rail';

@Component({
  selector: 'q-stub',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<p>stub</p>',
})
class StubComponent {}

const STOPS: readonly QRailItem[] = [
  { path: '.', icon: 'home', label: LocaleKeys.common.home, group: LocaleKeys.nav.groupToday },
  {
    path: 'hifz',
    icon: 'menu-book',
    label: LocaleKeys.childApp.hifzTitle,
    group: LocaleKeys.nav.groupToday,
  },
  {
    path: 'wallet',
    icon: 'wallet',
    label: LocaleKeys.parentWallet.title,
    group: LocaleKeys.nav.groupMine,
  },
];

/** The deck is a grid of sections, so the tests read it the way a thumb does. */
describe('QNavRail tile deck', () => {
  let fixture: ComponentFixture<QNavRail>;
  let element: HTMLElement;

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const sections = (): HTMLElement[] => [...element.querySelectorAll<HTMLElement>('.group')];
  const tiles = (): HTMLElement[] => [...element.querySelectorAll<HTMLElement>('.tile')];
  const labels = (): string[] =>
    tiles().map((tile) => tile.querySelector('.tag')?.textContent?.trim() ?? '');

  const find = async (text: string): Promise<void> => {
    const input = element.querySelector<HTMLInputElement>('.seek input')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await settle();
  };

  const fold = async (): Promise<void> => {
    element.querySelector<HTMLButtonElement>('.fold')!.click();
    await settle();
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [QNavRail, StubComponent],
      providers: [
        provideRouter([
          { path: '', component: StubComponent },
          { path: 'hifz', component: StubComponent },
          { path: 'wallet', component: StubComponent },
        ]),
      ],
    }).compileComponents();
    TestBed.inject(I18nService).setLang('ar');

    fixture = TestBed.createComponent(QNavRail);
    fixture.componentRef.setInput('stops', STOPS);
    element = fixture.nativeElement;
    await settle();
  });

  it('gathers the stops under the sections the shell declared, in that order', () => {
    expect(sections().map((one) => one.querySelector('.group-title')?.textContent?.trim())).toEqual(
      ['النهارده', 'حاجاتي'],
    );
    expect(sections()[0].querySelectorAll('.tile')).toHaveLength(2);
    expect(sections()[1].querySelectorAll('.tile')).toHaveLength(1);
  });

  it('wears the project mark where the Kaaba emoji used to sit', () => {
    expect(element.querySelector('.brand .mark svg path')).toBeTruthy();
  });

  it('strips the emoji the Flutter title carries and swaps in the stop glyph', () => {
    expect(labels()).toEqual(['الرئيسية', 'ورد الحفظ', 'المحفظة']);

    const glyph = tiles()[1].querySelector<HTMLElement>('.glyph');
    expect(glyph?.textContent?.trim()).toBe('');
    expect(glyph?.style.getPropertyValue('--tone-a')).toBe('#0d9488');
    expect(glyph?.querySelector('svg')).toBeTruthy();
  });

  it('filters the deck by the translated screen name and hides the empty section', async () => {
    await find('محفظة');

    expect(sections()).toHaveLength(1);
    expect(labels()).toEqual(['المحفظة']);
  });

  it('says so when the finder matches nothing, instead of drawing an empty panel', async () => {
    await find('مش موجودة');

    expect(sections()).toHaveLength(0);
    expect(element.querySelector('.miss')?.textContent?.trim()).toBe('مفيش شاشة بالاسم ده');
  });

  it('paints only the stop you are on', async () => {
    await TestBed.inject(Router).navigate(['/wallet']);
    await settle();

    const on = [...element.querySelectorAll('.cell--on')];
    expect(on).toHaveLength(1);
    expect(on[0].querySelector('a')?.getAttribute('href')).toBe('/wallet');
  });

  it('folds to the icon spine, remembers it, and clears the finder', async () => {
    await find('محفظة');
    await fold();

    expect(element.querySelector('.deck')?.classList.contains('deck--mini')).toBe(true);
    expect(element.querySelector('.seek')).toBeNull();
    expect(tiles()).toHaveLength(3);
    expect(localStorage.getItem('qurb.rail_collapsed')).toBe('1');

    await fold();

    expect(element.querySelector('.deck')?.classList.contains('deck--mini')).toBe(false);
    expect(element.querySelector('.seek')).toBeTruthy();
    expect(localStorage.getItem('qurb.rail_collapsed')).toBe('0');
  });
});
