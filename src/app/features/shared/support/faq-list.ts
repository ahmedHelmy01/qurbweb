import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FaqItem } from './data/support.models';

/**
 * `ServerFaqList`: the questions the server wrote, in the server's own order. A
 * `<details>` element is the accordion — it is keyboard reachable and open on
 * touch with no component state, which is what the Flutter expansion tiles do.
 */
@Component({
  selector: 'q-faq-list',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (items().length === 0) {
      <p class="q-muted">{{ LocaleKeys.parentSupport.faqEmpty | q }}</p>
    } @else {
      <dl class="list">
        @for (item of items(); track item.question) {
          <details class="q-card item">
            <summary>
              <strong>{{ item.question }}</strong>
            </summary>
            <p>{{ item.answer }}</p>
          </details>
        }
      </dl>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .list {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
        margin: 0;
      }
      .item {
        padding: var(--q-space-3) var(--q-space-4);
      }
      summary {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--q-space-2);
        cursor: pointer;
        list-style: none;
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
      }
      summary::-webkit-details-marker {
        display: none;
      }
      summary::after {
        content: '+';
        color: var(--q-primary);
        font-size: var(--q-size-md);
        font-weight: 900;
      }
      details[open] summary::after {
        content: '−';
      }
      .item p {
        margin: var(--q-space-2) 0 0;
        font-size: var(--q-size-sm);
        line-height: 1.7;
        color: var(--q-text-secondary);
      }
    `,
  ],
})
export class QFaqList {
  protected readonly LocaleKeys = LocaleKeys;

  readonly items = input.required<readonly FaqItem[]>();
}
