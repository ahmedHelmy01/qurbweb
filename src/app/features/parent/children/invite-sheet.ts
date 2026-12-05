import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QCodeBox } from '../../../ui/code-box';
import { InviteState } from './data/children.store';

/**
 * `invite_code_dialog.dart`: the code of one child, tap to copy, and the
 * regenerate button. When the server refused the read with 403 the dialog says so
 * and drops that button — regenerating would hit the same wall.
 */
@Component({
  selector: 'q-invite-sheet',
  imports: [QButton, QCodeBox, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-card sheet" [attr.aria-label]="title()">
      <h4>{{ title() }}</h4>

      @if (state().loading) {
        <div class="q-skeleton slot" aria-hidden="true"></div>
      } @else if (state().forbidden) {
        <p class="q-banner q-banner--error" role="alert">
          {{ LocaleKeys.parentChildren.inviteCodeForbidden | q }}
        </p>
      } @else if (state().code; as code) {
        <q-code-box [code]="code" />
        <p class="q-hint">{{ LocaleKeys.parentChildren.tapToCopyHint | q }}</p>
      } @else {
        <p class="q-banner q-banner--error" role="alert">
          {{ state().error ?? (LocaleKeys.parentChildren.codeFetchError | q) }}
        </p>
      }

      @if (error()) {
        <p class="q-banner q-banner--error" role="alert">{{ error() }}</p>
      }

      <div class="foot">
        <q-button variant="ghost" [block]="false" (pressed)="closed.emit()">
          {{ LocaleKeys.parentChildren.close | q }}
        </q-button>
        @if (!state().forbidden) {
          <q-button
            variant="gradient"
            [block]="false"
            [loading]="busy()"
            (pressed)="regenerated.emit()"
          >
            {{ LocaleKeys.parentChildren.regenerateCode | q }}
          </q-button>
        }
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .sheet {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
        border: 1px solid var(--q-primary);
      }
      .sheet h4 {
        margin: 0;
        font-size: var(--q-size-md);
        font-weight: 900;
        color: var(--q-text);
      }
      .slot {
        block-size: 54px;
      }
      .foot {
        display: flex;
        justify-content: flex-end;
        gap: var(--q-space-2);
      }
    `,
  ],
})
export class QInviteSheet {
  protected readonly LocaleKeys = LocaleKeys;

  readonly childName = input.required<string>();
  readonly state = input.required<InviteState>();
  readonly busy = input(false);
  readonly error = input<string | null>(null);

  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly regenerated = new EventEmitter<void>();

  private readonly i18n = inject(I18nService);

  protected readonly title = computed(() =>
    this.i18n.t(LocaleKeys.parentChildren.inviteCodeTitleWithName, {
      childName: this.childName(),
    }),
  );
}
