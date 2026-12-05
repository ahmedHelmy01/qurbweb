import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The project mark: a location pin with the family heart cut out of it — what
 * the app does is «متابعة», and the reason to watch a place is the family that
 * lives there. `q-nav-rail` wears it where the Kaaba emoji used to sit, and
 * `public/icon.svg` is the same art on the browser tab.
 */
@Component({
  selector: 'q-brand-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fill-rule="evenodd"
        d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.7c-1.9-1.45-2.85-2.4-2.85-3.53 0-.82.63-1.52 1.45-1.52.57 0 1.08.32 1.4.82.32-.5.83-.82 1.4-.82.82 0 1.45.7 1.45 1.52 0 1.13-.95 2.08-2.85 3.53z"
      />
    </svg>
  `,
  styles: [
    `
      :host {
        display: inline-grid;
        place-items: center;
        line-height: 0;
      }
    `,
  ],
})
export class QBrandMark {
  readonly size = input(22);
}
