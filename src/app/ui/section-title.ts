import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';

/**
 * The web twin of the Flutter section header: an emoji chip, a bold title and
 * an optional one-line explanation. The chip is what makes the blocks on the
 * parent home readable at a glance — the title alone used to disappear between
 * the cards.
 */
@Component({
  selector: 'q-section-title',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row">
      @if (emoji()) {
        <span class="chip" aria-hidden="true">{{ emoji() }}</span>
      }
      <div class="lines">
        <h2 class="title">{{ title() }}</h2>
        @if (sub()) {
          <p class="sub">{{ sub() }}</p>
        }
      </div>      @if (action()) {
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
        gap: 10px;
      }
      .chip {
        display: grid;
        place-items: center;
        inline-size: 38px;
        block-size: 38px;
        border-radius: 12px;
        background: var(--q-primary-light);
        border: 1px solid color-mix(in srgb, var(--q-primary) 14%, transparent);
        font-size: 19px;
        line-height: 1;
        flex: none;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
        flex: 1;
      }
      .title {
        font-size: 19px;
        font-weight: 900;
        letter-spacing: -0.2px;
        line-height: 1.35;
        color: var(--q-text);
      }
      .sub {
        font-size: 13px;
        font-weight: 600;
        line-height: 1.5;
        color: var(--q-text-secondary);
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
  /** A single emoji shown in the tinted square before the title. */
  readonly emoji = input<string>();
  readonly action = input<string>();

  @Output() readonly actionPressed = new EventEmitter<void>();
}
