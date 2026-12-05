import { Injectable, computed, signal } from '@angular/core';
import { LocaleKey } from './locale-keys';
import { ar } from './dictionary.ar';
import { en } from './dictionary.en';

export type QurbLang = 'ar' | 'en';

const STORAGE_KEY = 'qurb.language';

function storedLang(): QurbLang {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'ar' || saved === 'en') return saved;
  return 'ar';
}

/**
 * Replaces easy_localization: keys keep the `LocaleKeys` dotted form, so a
 * string copied from the Flutter app drops in unchanged. `{param}` slots are
 * filled like `tr(key, namedArgs: {...})`.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<QurbLang>(storedLang());

  /** Typing it this way means English has to answer every key Arabic does, or
   *  the file will not compile — a missing translation becomes a build error. */
  private readonly dictionaries: Record<QurbLang, Record<LocaleKey, string>> = { ar, en };

  readonly isRtl = computed(() => this.lang() === 'ar');

  readonly available: readonly QurbLang[] = ['ar', 'en'];

  t(key: LocaleKey, args?: Record<string, string | number>): string {
    const template = this.dictionaries[this.lang()][key];
    if (!args) return template;
    return Object.entries(args).reduce(
      (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
      template,
    );
  }

  setLang(lang: QurbLang): void {
    this.lang.set(lang);
    localStorage.setItem(STORAGE_KEY, lang);
    this.applyDocumentLocale(lang);
  }

  /** Called once at bootstrap so the very first paint is already RTL. */
  syncDocument(): void {
    this.applyDocumentLocale(this.lang());
  }

  private applyDocumentLocale(lang: QurbLang): void {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}
