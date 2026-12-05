import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';

/**
 * `hifz_header_card.dart`: the amber gradient hero of the hifz tab. The gold is
 * the memorization accent used across the app, not the flavor primary.
 */
@Component({
  selector: 'q-hifz-header',
  imports: [TranslatePipe, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="q-hero q-hero--gold">
      <div class="lines">
        <p class="q-hero__eyebrow">{{ LocaleKeys.parentHifz.subtitle | q }}</p>
        <h1 class="q-hero__title">{{ LocaleKeys.parentHifz.title | q }}</h1>
        <span class="pill">{{ LocaleKeys.parentHifz.progressInfo | q }}</span>
      </div>
      <span class="mark" aria-hidden="true"><q-icon name="book" [size]="30" /></span>
    </header>
  `,
  styles: [
    `
      header {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
      }
      .pill {
        margin-top: 10px;
        align-self: flex-start;
        padding: 6px 14px;
        border-radius: var(--q-radius-pill);
        background: rgba(255, 255, 255, 0.2);
        font-size: var(--q-size-xs);
        font-weight: 700;
      }
      .mark {
        margin-inline-start: auto;
        flex: none;
        display: grid;
        place-items: center;
        inline-size: 56px;
        block-size: 56px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.18);
      }
    `,
  ],
})
export class QHifzHeader {
  protected readonly LocaleKeys = LocaleKeys;

  /** Today's pages, already formatted — empty keeps the icon. */
  readonly todayLabel = input<string>('');
}
