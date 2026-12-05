import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { LocaleKeys } from '../core/i18n/locale-keys';
import { TranslatePipe } from '../core/i18n/translate.pipe';

/**
 * The invite-code box both Flutter dialogs draw (`invite_code_dialog.dart` and
 * `_CreatedChildCodeDialog`): a wide, letter-spaced code on a tinted panel that
 * copies itself to the clipboard on tap. Flutter gives no feedback for the copy;
 * the web marks it with a tick so the parent knows the tap landed.
 */
@Component({
  selector: 'q-code-box',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="code" [attr.aria-label]="LocaleKeys.parentChildren.copyCode | q" (click)="copy()">
      {{ code() }}
      @if (copied()) {
        <span class="tick" aria-hidden="true">✓</span>
      }
    </button>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .code {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--q-space-2);
        inline-size: 100%;
        border: 1px solid var(--q-primary);
        border-radius: var(--q-radius);
        background: var(--q-primary-light);
        color: var(--q-primary);
        font-family: ui-monospace, monospace;
        font-size: var(--q-size-xl);
        font-weight: 900;
        letter-spacing: 4px;
        padding: var(--q-space-3);
        cursor: pointer;
      }
      .tick {
        color: var(--q-success);
        letter-spacing: 0;
        font-size: var(--q-size-md);
      }
    `,
  ],
})
export class QCodeBox {
  protected readonly LocaleKeys = LocaleKeys;

  readonly code = input.required<string>();

  protected readonly copied = signal(false);

  protected copy(): void {
    void navigator.clipboard?.writeText(this.code());
    this.copied.set(true);
  }
}
