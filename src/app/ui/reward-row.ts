import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The one reward row both flavors draw: `rewards_tiles.dart` and the two
 * `server_*_section.dart` rows are the same shape — a glyph, the title, up to two
 * grey lines under it, and the verbs on the trailing edge. The verbs stay with
 * each screen because only the child requests and only the parent decides.
 *
 * `accent` re-tints the card the way `q-settings-row` does: the parent's waiting
 * requests wear Flutter's pink, everything else keeps the flavor's primary.
 */
@Component({
  selector: 'q-reward-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row" [class.row--wait]="wait()" [style.--q-accent]="accent()">
      <span class="glyph" aria-hidden="true">{{ emoji() }}</span>
      <div class="text">
        <strong>{{ title() }}</strong>
        @for (note of notes(); track note) {
          <span [class.note--flag]="flag()">{{ note }}</span>
        }
      </div>
      <span class="acts"><ng-content /></span>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .row {
        --tint: color-mix(in srgb, var(--q-accent) 25%, transparent);
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        background: var(--q-surface);
        border: 1px solid var(--tint);
        border-radius: var(--q-radius-sm);
        padding: var(--q-space-3);
      }
      .row--wait {
        background: color-mix(in srgb, var(--q-accent) 8%, var(--q-surface));
      }
      .glyph {
        flex: none;
        font-size: var(--q-size-lg);
        line-height: 1;
      }
      .text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        flex: 1;
        min-width: 0;
      }
      .text strong {
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
      }
      .text span {
        font-size: var(--q-size-xs);
        color: var(--q-text-secondary);
      }
      .note--flag {
        font-weight: 900;
        color: var(--q-primary-dark);
      }
      .acts {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        flex: none;
      }
    `,
  ],
})
export class QRewardRow {
  readonly emoji = input('🎁');
  readonly title = input.required<string>();
  /** The already-translated lines under the title, in the order Flutter prints them. */
  readonly notes = input<readonly string[]>([]);
  /** A flag line is the reward's own state (cost, pending) rather than a caption. */
  readonly flag = input(false);
  readonly wait = input(false);
  /** Always written, so the card never picks up the theme's gold accent. */
  readonly accent = input('var(--q-primary)');
}
