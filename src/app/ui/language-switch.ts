import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService, QurbLang } from '../core/i18n/i18n.service';
import { QIcon } from './icon';

/** Language picker on the auth screens and inside the account screen. */
@Component({
  selector: 'q-language-switch',
  imports: [QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="switch" role="group" [attr.aria-label]="i18n.t('common.language')">
      <q-icon name="language" [size]="16" />
      @for (code of i18n.available; track code) {
        <button
          type="button"
          class="chip"
          [class.chip--on]="i18n.lang() === code"
          [attr.aria-pressed]="i18n.lang() === code"
          (click)="i18n.setLang(code)"
        >
          {{ label(code) }}
        </button>
      }
    </div>
  `,
  styles: [
    `
      .switch {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px;
        border-radius: var(--q-radius-pill);
        background: var(--q-surface);
        box-shadow: var(--q-shadow-card);
        color: var(--q-text-hint);
      }
      .chip {
        border: none;
        background: transparent;
        border-radius: var(--q-radius-pill);
        padding: 6px 14px;
        font-size: var(--q-size-xs);
        font-weight: 800;
        color: var(--q-text-secondary);
        cursor: pointer;
        transition:
          background var(--q-transition),
          color var(--q-transition);
      }
      .chip--on {
        background: var(--q-primary);
        color: var(--q-text-on-primary);
      }
    `,
  ],
})
export class QLanguageSwitch {
  protected readonly i18n = inject(I18nService);

  protected label(code: QurbLang): string {
    return code === 'ar' ? 'العربية' : 'English';
  }
}
