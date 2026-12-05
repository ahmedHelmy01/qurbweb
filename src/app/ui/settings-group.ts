import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * `settings_group_card.dart`: one titled card holding the rows of a settings
 * group (family / app / account). The rows are projected so each screen keeps
 * its own actions without restyling the card.
 */
@Component({
  selector: 'q-settings-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-card group">
      <h3>{{ title() }}</h3>
      <ng-content />
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      h3 {
        margin: 0 0 4px;
        padding-block-end: var(--q-space-2);
        border-block-end: 1px solid color-mix(in srgb, var(--q-border) 60%, transparent);
        font-size: var(--q-size-xs);
        font-weight: 900;
        letter-spacing: 0.4px;
        text-transform: uppercase;
        color: var(--q-text-hint);
      }
    `,
  ],
})
export class QSettingsGroup {
  readonly title = input.required<string>();
}
