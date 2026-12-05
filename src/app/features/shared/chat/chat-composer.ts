import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  input,
  signal,
} from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QIcon } from '../../../ui/icon';

/**
 * The one-line composer. Enter sends, the button sends, and an empty note sends
 * nothing — the POST is `{message}` and the route refuses a blank one with 422.
 */
@Component({
  selector: 'q-chat-composer',
  imports: [TranslatePipe, QButton, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="bar" (submit)="sendNow($event)">
      <label class="sr-only" for="chat-note">{{ LocaleKeys.common.yourMessage | q }}</label>
      <input
        id="chat-note"
        name="note"
        autocomplete="off"
        maxlength="500"
        [placeholder]="LocaleKeys.common.yourMessage | q"
        [disabled]="busy()"
        [value]="draft()"
        (input)="draft.set(valueOf($event))"
      />
      <q-button
        type="submit"
        variant="gradient"
        [block]="false"
        [loading]="busy()"
        [disabled]="draft().trim() === ''"
      >
        <span class="send">
          <q-icon name="send" [size]="18" [flipInRtl]="true" />
          {{ LocaleKeys.common.sendMessage | q }}
        </span>
      </q-button>
    </form>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .bar {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
      }
      input {
        flex: 1;
        min-width: 0;
        padding: 14px 16px;
        border-radius: var(--q-radius-pill);
        border: 1.5px solid var(--q-border);
        background: var(--q-surface);
        color: var(--q-text);
        font: inherit;
        font-size: var(--q-size-sm);
      }
      input:focus-visible {
        outline: none;
        border-color: var(--q-primary);
      }
      input:disabled {
        opacity: 0.6;
      }
      .sr-only {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .send {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
    `,
  ],
})
export class QChatComposer {
  protected readonly LocaleKeys = LocaleKeys;

  readonly busy = input(false);

  @Output() readonly sent = new EventEmitter<string>();

  protected readonly draft = signal('');

  protected readonly valueOf = (event: Event): string => (event.target as HTMLInputElement).value;

  /**
   * `(submit)` rather than `ngSubmit`: the form directive is not imported here,
   * and a native submit would reload the page instead of sending.
   */
  protected sendNow(event: Event): void {
    event.preventDefault();
    const text = this.draft().trim();
    if (text === '') return;
    this.draft.set('');
    this.sent.emit(text);
  }
}
