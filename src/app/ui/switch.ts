import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';

/**
 * The switch the privacy tiles carry. It stays a real `input[type=checkbox]` with
 * `role="switch"` so it is keyboard reachable and announced, and it never nests
 * inside the row's own button — `q-settings-row` projects it as a sibling.
 */
@Component({
  selector: 'q-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="wrap" [class.wrap--busy]="busy()">
      <input
        type="checkbox"
        role="switch"
        [checked]="checked()"
        [disabled]="busy()"
        [attr.aria-label]="label()"
        (change)="toggled.emit($any($event.target).checked)"
      />
      <span class="track" aria-hidden="true"><span class="knob"></span></span>
    </label>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }
      .wrap {
        position: relative;
        display: inline-grid;
        place-items: center;
        cursor: pointer;
      }
      .wrap--busy {
        cursor: progress;
        opacity: 0.55;
      }
      input {
        position: absolute;
        inset: 0;
        inline-size: 100%;
        block-size: 100%;
        margin: 0;
        opacity: 0;
        cursor: inherit;
      }
      input:focus-visible + .track {
        outline: 2px solid var(--q-primary);
        outline-offset: 2px;
      }
      .track {
        inline-size: 46px;
        block-size: 26px;
        border-radius: var(--q-radius-pill);
        background: color-mix(in srgb, var(--q-border) 70%, transparent);
        display: grid;
        place-items: center;
        transition: background 0.18s ease;
      }
      input:checked + .track {
        background: var(--q-primary);
      }
      .knob {
        inline-size: 20px;
        block-size: 20px;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
        transform: translateX(-10px);
        transition: transform 0.18s ease;
      }
      input:checked + .track .knob {
        transform: translateX(10px);
      }
      /* The knob travels with the reading direction, so "on" is always the far edge. */
      :host-context([dir='rtl']) .knob {
        transform: translateX(10px);
      }
      :host-context([dir='rtl']) input:checked + .track .knob {
        transform: translateX(-10px);
      }
    `,
  ],
})
export class QSwitch {
  readonly checked = input(false);
  readonly busy = input(false);
  /** The row's title, so the hidden input still has an accessible name. */
  readonly label = input('');

  @Output() readonly toggled = new EventEmitter<boolean>();
}
