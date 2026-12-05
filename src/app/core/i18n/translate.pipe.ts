import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from './i18n.service';
import { LocaleKey } from './locale-keys';

/**
 * `{{ 'common.login' | q }}`.
 *
 * The argument is typed as the `LocaleKey` union, so a mistyped dotted key is a
 * compile error rather than a key printed to the user. Impure on purpose: it
 * reads the `lang` signal, so switching language re-renders every label.
 */
@Pipe({ name: 'q', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(key: LocaleKey, args?: Record<string, string | number>): string {
    // Reading nothing else here is fine: `t()` reads the `lang` signal, and an
    // impure pipe re-runs on every change detection of the host view.
    return this.i18n.t(key, args);
  }
}
