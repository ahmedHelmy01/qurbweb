import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ChildOutboxStore } from '../data/child-outbox.store';

/**
 * The web twin of `child_outbox.dart`'s queue, and the only place its contents
 * become visible. A row is a real log the network swallowed — ledger, amount,
 * name and how long it has waited — so an empty queue renders no card at all and
 * the one button posts them through `POST api/v1/child/sync/batch`.
 */
@Component({
  selector: 'q-child-outbox-card',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (store.count() > 0) {
      <section class="q-card outbox">
        <header class="head">
          <h2 class="title">{{ LocaleKeys.childOutbox.section | q }}</h2>
          <span class="count">
            {{ LocaleKeys.childOutbox.count | q: { count: store.count() } }}
          </span>
        </header>
        <p class="hint">{{ LocaleKeys.childOutbox.hint | q }}</p>

        <ul class="rows">
          @for (row of store.rows(); track row.key) {
            <li class="row">
              <span class="icon" aria-hidden="true">{{ row.icon }}</span>
              <span class="grow">
                <span class="label">
                  {{ row.label }}
                  @if (row.amount) {
                    <b>· {{ row.amount }}</b>
                  }
                </span>
                @if (row.name) {
                  <span class="name">{{ row.name }}</span>
                }
              </span>
              <span class="when">{{ row.when }}</span>
            </li>
          }
        </ul>

        @if (store.note()) {
          <p class="note">{{ store.note() }}</p>
        }

        <button type="button" class="q-btn send" [disabled]="store.flushing()" (click)="send()">
          {{
            (store.flushing() ? LocaleKeys.childOutbox.retrying : LocaleKeys.childOutbox.retry) | q
          }}
        </button>
      </section>
    }
  `,
  styles: [
    `
      :host {
        /* No queue, no box: an empty host must not steal a gap from the screen. */
        display: contents;
      }
      .outbox {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
        border: 1px solid var(--q-primary-light);
      }
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--q-space-3);
      }
      .title {
        margin: 0;
        font-size: var(--q-size-md);
        font-weight: 900;
        color: var(--q-text);
      }
      .count {
        padding: 2px 10px;
        border-radius: var(--q-radius-pill);
        background: var(--q-primary-light);
        color: var(--q-primary-dark);
        font-size: var(--q-size-xs);
        font-weight: 800;
      }
      .hint {
        margin: 0;
        font-size: var(--q-size-xs);
        color: var(--q-text-secondary);
      }
      .rows {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .row {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        padding: var(--q-space-2) var(--q-space-3);
        border-radius: var(--q-radius-sm);
        background: var(--q-field-fill);
      }
      .icon {
        flex: none;
        font-size: var(--q-size-lg);
      }
      .grow {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .label {
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
      }
      .label b {
        font-weight: 700;
        color: var(--q-text-secondary);
      }
      .name {
        font-size: var(--q-size-xs);
        color: var(--q-text-secondary);
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .when {
        flex: none;
        font-size: var(--q-size-xs);
        color: var(--q-text-hint);
      }
      .note {
        margin: 0;
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-primary-dark);
      }
      .send {
        align-self: flex-start;
      }
    `,
  ],
})
export class QChildOutboxCard {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly store = inject(ChildOutboxStore);

  /** The child pressing it runs the same trip the shell runs when the network returns. */
  protected send(): void {
    void this.store.flush();
  }
}
