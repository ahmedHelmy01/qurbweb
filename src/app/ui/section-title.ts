import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';

/**
 * The web twin of the Flutter section header row: bold title, optional grey
 * subtitle and an optional text button on the trailing edge.
 */
@Component({
  selector: 'q-section-title',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row">
      <div class="lines">
        <h3>{{ title() }}</h3>
        @if (sub()) {
          <span class="q-hint">{{ sub() }}</span>
        }
      </div>
      @if (action()) {
        <button type="button" class="act" (click)="actionPressed.emit()">
          {{ action() }}
        </button>
      }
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
        justify-content: space-between;
        gap: var(--q-space-2);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      h3 {
        font-size: var(--q-size-lg);
        font-weight: 900;
        color: var(--q-text);
      }
      .act {
        flex: none;
        border: none;
        background: transparent;
        color: var(--q-primary);
        font-size: var(--q-size-sm);
        font-weight: 800;
        cursor: pointer;
        padding: 4px 8px;
        border-radius: var(--q-radius-sm);
      }
      .act:hover {
        background: var(--q-primary-light);
      }
    `,
  ],
})
export class QSectionTitle {
  readonly title = input.required<string>();
  readonly sub = input<string>();
  readonly action = input<string>();

  @Output() readonly actionPressed = new EventEmitter<void>();
}
