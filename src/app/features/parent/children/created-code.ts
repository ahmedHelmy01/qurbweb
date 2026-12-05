import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QCodeBox } from '../../../ui/code-box';
import { CreatedCode } from './data/children.store';

/**
 * `_CreatedChildCodeDialog`: the card shown once, right after `POST /children`.
 * The server hands the code over with the created record and may refuse the same
 * code later, so this card is the parent's only guaranteed look at it.
 */
@Component({
  selector: 'q-created-child-code',
  imports: [QButton, QCodeBox, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-card sheet" [attr.aria-label]="title()">
      <h4>{{ title() }}</h4>
      <q-code-box [code]="created().code" />
      <p class="q-hint steps">{{ LocaleKeys.parentChildren.inviteCodeSteps | q }}</p>
      <q-button variant="gradient" [block]="false" (pressed)="dismissed.emit()">
        {{ LocaleKeys.parentChildren.done | q }}
      </q-button>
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
        border: 1px solid var(--q-success);
      }
      .sheet h4 {
        margin: 0;
        font-size: var(--q-size-md);
        font-weight: 900;
        color: var(--q-text);
      }
      .steps {
        text-align: center;
      }
    `,
  ],
})
export class QCreatedChildCode {
  protected readonly LocaleKeys = LocaleKeys;

  readonly created = input.required<CreatedCode>();

  @Output() readonly dismissed = new EventEmitter<void>();

  private readonly i18n = inject(I18nService);

  protected readonly title = computed(() =>
    this.i18n.t(LocaleKeys.parentChildren.inviteCodeTitleWithName, {
      childName: this.created().name,
    }),
  );
}
