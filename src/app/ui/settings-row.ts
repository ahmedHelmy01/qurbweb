import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { QIcon } from './icon';

/**
 * `settings_group_card.dart` tile: tinted icon, title, optional subtitle and an
 * optional trailing control. The tap target and the projected control are
 * siblings — a nested button inside a button is not valid markup, and a settings
 * row that carries a switch needs the switch to stay reachable by keyboard.
 */
@Component({
  selector: 'q-settings-row',
  imports: [QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row" [style.--q-accent]="accent()">
      <button type="button" class="hit" [class.hit--idle]="!hasAction()" (click)="pressed.emit()">
        <span class="mark" aria-hidden="true"><q-icon [name]="icon()" [size]="19" /></span>
        <span class="lines">
          <strong>{{ title() }}</strong>
          @if (sub()) {
            <span class="q-hint">{{ sub() }}</span>
          }
        </span>
        @if (chevron()) {
          <q-icon class="arrow" name="chevron-right" [size]="18" [flipInRtl]="true" />
        }
      </button>
      <span class="trail"><ng-content /></span>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .row {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        padding-block: var(--q-space-1);
        border-block-end: 1px solid color-mix(in srgb, var(--q-border) 60%, transparent);
      }
      :host:last-child .row {
        border-block-end: none;
      }
      .hit {
        display: flex;
        flex: 1;
        align-items: center;
        gap: var(--q-space-3);
        min-width: 0;
        border: none;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
        padding: calc(var(--q-space-2) - 1px) 0;
      }
      .hit--idle {
        cursor: default;
      }
      .mark {
        display: grid;
        place-items: center;
        flex: none;
        inline-size: 38px;
        block-size: 38px;
        border-radius: var(--q-radius-sm);
        background: color-mix(in srgb, var(--q-accent) 12%, transparent);
        color: var(--q-accent);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }
      .lines strong {
        font-size: var(--q-size-sm);
        font-weight: 800;
      }
      .arrow {
        flex: none;
        color: color-mix(in srgb, var(--q-accent) 60%, transparent);
      }
      .trail {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        flex: none;
      }
    `,
  ],
})
export class QSettingsRow {
  readonly title = input.required<string>();
  readonly sub = input<string>();
  readonly icon = input.required<string>();
  readonly accent = input('var(--q-primary)');
  /** The arrow only appears on rows that go somewhere. */
  readonly chevron = input(false);
  /** A row that only carries a control (the language switch) is not tappable. */
  readonly hasAction = input(false);

  @Output() readonly pressed = new EventEmitter<void>();
}
