import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { filterLabelKey } from './notification-mappers';

/**
 * `filter_chip.dart` × `child_notifications_screen`: the horizontal category
 * filter. Selection is held as the stable id, so switching language mid-session
 * repaints the labels without losing the filter.
 */
@Component({
  selector: 'q-filter-chips',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chips" role="group">
      @for (key of keys(); track key) {
        <button
          type="button"
          class="chip"
          [class.chip--on]="key === selected()"
          [attr.aria-pressed]="key === selected()"
          (click)="changed.emit(key)"
        >
          {{ filterLabelKey(key) | q }}
        </button>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .chips {
        display: flex;
        gap: var(--q-space-2);
        overflow-x: auto;
        padding-block-end: 4px;
        scrollbar-width: none;
      }
      .chip {
        flex: none;
        border: 1px solid var(--q-border);
        background: var(--q-surface);
        color: var(--q-text-secondary);
        border-radius: var(--q-radius-pill);
        padding: 7px 14px;
        font: inherit;
        font-size: var(--q-size-xs);
        font-weight: 800;
        cursor: pointer;
        transition:
          background var(--q-transition),
          color var(--q-transition),
          border-color var(--q-transition);
      }
      .chip--on {
        background: var(--q-primary);
        border-color: var(--q-primary);
        color: var(--q-text-on-primary);
      }
    `,
  ],
})
export class QFilterChips {
  protected readonly filterLabelKey = filterLabelKey;

  readonly keys = input<readonly string[]>([]);
  readonly selected = input('all');

  @Output() readonly changed = new EventEmitter<string>();
}
