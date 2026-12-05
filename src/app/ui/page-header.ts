import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The title row every pushed screen wears (Flutter `AppBar.title`). The back
 * control is the shared `QBackBar` above it, so every page has one instead of
 * only the pages that happened to draw a header. Whatever the caller projects
 * lands on the trailing edge, where the badge button sits.
 */
@Component({
  selector: 'q-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bar">
      <h1>{{ title() }}</h1>
      <ng-content />
    </header>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .bar {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        padding: var(--q-space-2) var(--q-space-4) 0;
      }
      h1 {
        flex: 1;
        min-width: 0;
        font-size: var(--q-size-xl);
        font-weight: 900;
        margin: 0;
      }
    `,
  ],
})
export class QPageHeader {
  readonly title = input.required<string>();
}
