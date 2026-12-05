import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  computed,
  input,
} from '@angular/core';
import { QIcon } from './icon';

/** `AuthSubmitButton` / `AppButton`: gradient fill, own spinner, 54px tall. */
@Component({
  selector: 'q-button',
  imports: [QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      [type]="type()"
      class="q-btn"
      [class.q-btn--block]="block()"
      [class.q-btn--gradient]="variant() === 'gradient'"
      [class.q-btn--outline]="variant() === 'outline'"
      [class.q-btn--ghost]="variant() === 'ghost'"
      [disabled]="blocked()"
      (click)="pressed.emit()"
    >
      @if (loading()) {
        <span class="q-btn__spinner" aria-hidden="true"></span>
      } @else if (icon()) {
        <q-icon [name]="icon()!" [size]="20" />
      }
      <span class="q-btn__label"><ng-content /></span>
    </button>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .q-btn__spinner {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 2.5px solid rgba(255, 255, 255, 0.35);
        border-top-color: #fff;
        animation: q-spin 0.75s linear infinite;
      }
      @keyframes q-spin {
        to {
          transform: rotate(360deg);
        }
      }
    `,
  ],
})
export class QButton {
  readonly variant = input<'filled' | 'gradient' | 'outline' | 'ghost'>('gradient');
  /** `submit` inside a form so Enter works; plain buttons stay `button`. */
  readonly type = input<'button' | 'submit'>('button');
  readonly icon = input<string>();
  readonly loading = input(false);
  readonly disabled = input(false);
  readonly block = input(true);

  @Output() readonly pressed = new EventEmitter<void>();

  protected readonly blocked = computed(() => this.loading() || this.disabled());
}
