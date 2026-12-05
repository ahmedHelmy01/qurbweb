import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LocaleKey } from '../core/i18n/locale-keys';
import { TranslatePipe } from '../core/i18n/translate.pipe';

/** Server totals shown above the rows — `null` renders a dash, never a guess. */
export interface HistoryChip {
  readonly label: LocaleKey;
  readonly value: string | null;
}

/** One already-formatted history row: both flavors map their own model into it. */
export interface HistoryRow {
  readonly id: string;
  readonly emoji: string;
  readonly title: string;
  readonly meta: string;
  readonly when: string;
}

/**
 * `ServerHifzSection` / the study and sport history cards, generalized: totals
 * the server answered, then the recent sessions newest-first. Used by the
 * parent's hifz tab and by all three child progress screens, so neither flavor
 * grows its own copy of this list.
 */
@Component({
  selector: 'q-history-card',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card">
      @if (titleKey(); as key) {
        <p class="head">{{ key | q }}</p>
      }

      <div class="totals">
        @for (chip of chips(); track chip.label) {
          <div class="chip">
            <span class="key">{{ chip.label | q }}</span>
            <strong>{{ chip.value ?? '—' }}</strong>
          </div>
        }
      </div>

      @if (rows().length === 0) {
        <div class="q-empty">
          <span class="q-empty__emoji" aria-hidden="true">🌱</span>
          <span>{{ emptyKey() | q }}</span>
        </div>
      } @else {
        <ul class="rows">
          @for (row of rows(); track row.id) {
            <li class="row">
              <span class="mark" aria-hidden="true">{{ row.emoji }}</span>
              <div class="lines">
                <strong>{{ row.title }}</strong>
                <span class="q-hint">{{ row.meta }}</span>
              </div>
              <span class="when">{{ row.when }}</span>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: [
    `
      .head {
        margin: 0 0 var(--q-space-3);
        color: var(--q-text);
        font-size: var(--q-size-md);
        font-weight: 800;
      }
      .totals {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: var(--q-space-2);
      }
      .chip {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: var(--q-space-2);
        border-radius: var(--q-radius-sm);
        background: var(--q-primary-light);
      }
      .key {
        color: var(--q-text-secondary);
        font-size: var(--q-size-xs);
        font-weight: 700;
      }
      .chip strong {
        color: var(--q-primary);
        font-size: var(--q-size-md);
      }
      .rows {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
        margin: var(--q-space-4) 0 0;
        padding: 0;
        list-style: none;
      }
      .row {
        display: grid;
        grid-template-columns: 34px minmax(0, 1fr) auto;
        align-items: center;
        gap: var(--q-space-3);
        padding-block-end: var(--q-space-3);
        border-block-end: 1px dashed var(--q-border);
      }
      .row:last-child {
        padding-block-end: 0;
        border-block-end: none;
      }
      .mark {
        display: grid;
        place-items: center;
        inline-size: 34px;
        block-size: 34px;
        border-radius: var(--q-radius-sm);
        background: var(--q-field-fill);
        font-size: 17px;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        color: var(--q-text);
        font-size: var(--q-size-sm);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .when {
        color: var(--q-text-hint);
        font-size: var(--q-size-xs);
        white-space: nowrap;
      }
    `,
  ],
})
export class QHistoryCard {
  readonly chips = input.required<readonly HistoryChip[]>();
  readonly rows = input.required<readonly HistoryRow[]>();
  readonly emptyKey = input.required<LocaleKey>();
  readonly titleKey = input<LocaleKey | null>(null);
}
