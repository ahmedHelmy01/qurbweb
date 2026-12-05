import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  inject,
  input,
} from '@angular/core';
import { I18nService } from '../core/i18n/i18n.service';
import { LocaleKey } from '../core/i18n/locale-keys';

/** One selectable chip: the value sent to the server, plus its label source. */
export interface ChipOption {
  readonly value: string;
  /** A locale key translates it; omit it to show the raw value (e.g. `0.5`). */
  readonly label?: LocaleKey;
  /** Pre-formatted text for labels that need a number inside them (`30 دقيقة`). */
  readonly text?: string;
}

/**
 * `AppChipPicker` / `LogHifzSheet`'s `_chipRow`: the pill toggle group used for
 * the hifz type, the quick page counts and the child-app chips. Selection is the
 * stable value, so a language switch only repaints the label.
 */
@Component({
  selector: 'q-chip-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="chips" role="group">
      @for (option of options(); track option.value) {
        <button
          type="button"
          class="chip"
          [class.chip--on]="isOn(option.value)"
          [attr.aria-pressed]="isOn(option.value)"
          (click)="chosen.emit(option.value)"
        >
          {{ labelOf(option) }}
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
        flex-wrap: wrap;
        gap: var(--q-space-2);
      }
      .chip {
        border: 1.5px solid var(--q-border);
        background: var(--q-surface);
        color: var(--q-text-secondary);
        border-radius: var(--q-radius-pill);
        padding: 6px 14px;
        font: inherit;
        font-size: var(--q-size-sm);
        cursor: pointer;
        transition:
          background var(--q-transition),
          color var(--q-transition);
      }
      .chip--on {
        border-color: var(--q-primary);
        background: var(--q-primary);
        color: var(--q-text-on-primary);
        font-weight: 800;
      }
    `,
  ],
})
export class QChipSelect {
  readonly options = input.required<readonly ChipOption[]>();
  /** One selection, or the set the schedule's day chips switch on together. */
  readonly selected = input<string | readonly string[]>('');

  @Output() readonly chosen = new EventEmitter<string>();

  private readonly i18n = inject(I18nService);

  /** `text` wins: it already carries the number the locale's wording needs. */
  protected labelOf(option: ChipOption): string {
    if (option.text !== undefined) return option.text;
    return option.label === undefined ? option.value : this.i18n.t(option.label);
  }

  protected isOn(value: string): boolean {
    const picked = this.selected();
    return typeof picked === 'string' ? picked === value : picked.includes(value);
  }
}
