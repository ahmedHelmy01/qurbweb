import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';

/** `TrustPill`: the shield note that closes the child home tab. */
@Component({
  selector: 'q-trust-note',
  imports: [TranslatePipe, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="q-card note">
      <span class="shield" aria-hidden="true"><q-icon name="security" [size]="18" /></span>
      <span>{{ LocaleKeys.childApp.trustNote | q }}</span>
    </p>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .note {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        padding-inline: var(--q-space-3);
        padding-block: var(--q-space-3);
        border: 1px solid color-mix(in srgb, var(--q-info) 25%, transparent);
        font-size: var(--q-size-sm);
        font-weight: 600;
        color: var(--q-text-secondary);
      }
      .shield {
        flex: none;
        display: grid;
        place-items: center;
        inline-size: 34px;
        block-size: 34px;
        border-radius: 50%;
        background: color-mix(in srgb, var(--q-info) 12%, transparent);
        color: var(--q-info);
      }
    `,
  ],
})
export class QTrustNote {
  protected readonly LocaleKeys = LocaleKeys;
}
