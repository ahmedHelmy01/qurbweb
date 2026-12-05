import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { QIcon } from './icon';

/**
 * The one back control of the app, pinned above the page so every parent and
 * child screen shows it in the same place — Flutter's `AppBar` back arrow,
 * which the web pages were only drawing when they happened to own a header.
 * Sticky so it stays reachable while the page scrolls.
 */
@Component({
  selector: 'q-back-bar',
  imports: [QIcon, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bar">
      <a class="back" [routerLink]="backHref()" [attr.aria-label]="'common.back' | q">
        <q-icon name="arrow-back" [size]="20" [flipInRtl]="true" />
      </a>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        position: sticky;
        inset-block-start: 0;
        z-index: 20;
        background: var(--q-background);
      }
      .bar {
        display: flex;
        align-items: center;
        padding: 12px var(--q-space-4) 0;
      }
      .back {
        display: grid;
        place-items: center;
        inline-size: 40px;
        block-size: 40px;
        border-radius: 50%;
        background: var(--q-surface);
        color: var(--q-text);
        box-shadow: var(--q-shadow-card);
      }
    `,
  ],
})
export class QBackBar {
  /** Where «رجوع» lands — the role's home unless the shell says otherwise. */
  readonly backHref = input('/');
}
