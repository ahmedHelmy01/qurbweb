import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';
import { Place } from '../data/parent.models';
import { placeEmoji, placeLabelKey } from './place-labels';

/** One saved place: the `parent_location_screen.dart` tile with its delete button. */
@Component({
  selector: 'q-place-row',
  imports: [TranslatePipe, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card row">
      <span class="emoji" aria-hidden="true">{{ emoji() }}</span>
      <div class="lines">
        <strong>{{ place().name }}</strong>
        <span class="q-hint">{{ labelKey() | q }}</span>
        @if (place().lat !== null && place().lng !== null) {
          <span class="coords">
            {{ LocaleKeys.parentLocation.coordsLabel | q }}: {{ place().lat }}, {{ place().lng }}
          </span>
        }
      </div>
      <button
        type="button"
        class="trash"
        [attr.aria-label]="LocaleKeys.common.delete | q"
        (click)="remove.emit(place().id)"
      >
        <q-icon name="close" [size]="18" />
      </button>
    </div>
  `,
  styles: [
    `
      .row {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        padding-block: var(--q-space-3);
      }
      .emoji {
        font-size: 22px;
        flex: none;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        font-size: var(--q-size-md);
        font-weight: 900;
      }
      .coords {
        font-size: var(--q-size-xs);
        color: var(--q-text-secondary);
      }
      .trash {
        margin-inline-start: auto;
        display: grid;
        place-items: center;
        inline-size: 32px;
        block-size: 32px;
        flex: none;
        border: none;
        border-radius: 50%;
        background: var(--q-field-fill);
        color: var(--q-error);
        cursor: pointer;
      }
    `,
  ],
})
export class QPlaceRow {
  protected readonly LocaleKeys = LocaleKeys;

  readonly place = input.required<Place>();

  /** Computed so the label and language stay reactive. */
  protected readonly emoji = () => placeEmoji(this.place().label);
  protected readonly labelKey = () => placeLabelKey(this.place().label);

  @Output() readonly remove = new EventEmitter<string>();
}
