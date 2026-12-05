import { TestBed } from '@angular/core/testing';
import { ar } from './dictionary.ar';
import { en } from './dictionary.en';
import { I18nService } from './i18n.service';
import { LocaleKeys } from './locale-keys';

const allArKeys = Object.keys(ar).sort();
const everyConstant = Object.values(LocaleKeys).flatMap((group) =>
  Object.values(group as Record<string, string>),
);

describe('dictionaries', () => {
  it('answers exactly the same keys in both languages', () => {
    expect(Object.keys(en).sort()).toEqual(allArKeys);
  });

  it('resolves every LocaleKeys constant to a real entry', () => {
    const dictionary = new Set(allArKeys);
    expect(everyConstant.filter((key) => !dictionary.has(key))).toEqual([]);
  });

  it('never leaves a value equal to its own key (that is what users would read)', () => {
    const untranslated = Object.entries(ar).filter(([key, value]) => key === value);
    expect(untranslated).toEqual([]);
  });

  it('keeps every ported group present in the constants map', () => {
    const groupsInKeys = new Set(everyConstant.map((key) => key.split('.')[0]));
    const portedGroups = new Set(
      allArKeys
        .filter((key) => key.startsWith('parent_home.') || key.startsWith('child_app.'))
        .map((key) => key.split('.')[0]),
    );
    expect([...portedGroups].every((group) => groupsInKeys.has(group))).toBe(true);
  });
});

describe('I18nService', () => {
  let i18n: I18nService;

  beforeEach(() => {
    localStorage.clear();
    i18n = TestBed.inject(I18nService);
  });

  it('starts in Arabic and fills {param} slots like tr(namedArgs:)', () => {
    expect(i18n.lang()).toBe('ar');
    expect(i18n.t(LocaleKeys.parentHome.childrenTracked, { count: 2 })).toBe('2 أولاد بيتتابعوا');
  });

  it('switches copy and document direction together', () => {
    i18n.setLang('en');

    expect(i18n.t(LocaleKeys.parentHome.title)).toBe('Tracking Dashboard');
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');

    i18n.setLang('ar');
    expect(document.documentElement.dir).toBe('rtl');
  });
});
