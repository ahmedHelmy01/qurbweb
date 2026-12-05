import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { QIcon } from './icon';

/** `AuthErrorBox`: error at 8% fill, 30% border, 12px bold text. */
@Component({
  selector: 'q-error-box',
  imports: [QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box" role="alert">
      <q-icon name="error" [size]="18" />
      <span>{{ text() }}</span>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .box {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 12px;
        border-radius: 10px;
        border: 1px solid color-mix(in srgb, var(--q-error) 30%, transparent);
        background: color-mix(in srgb, var(--q-error) 8%, transparent);
        color: var(--q-error);
        font-size: 12px;
        font-weight: 700;
        line-height: 1.5;
      }
      .box q-icon {
        flex: none;
        margin-top: 1px;
      }
    `,
  ],
})
export class QErrorBox {
  readonly text = input.required<string>();
}
