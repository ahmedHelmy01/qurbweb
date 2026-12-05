import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { LocaleKey } from '../core/i18n/locale-keys';
import { TranslatePipe } from '../core/i18n/translate.pipe';

/** The parent's child switcher, i.e. the Flutter `ChildTabsBar`. */
export interface ChildTab {
  readonly id: string;
  readonly name: string;
  readonly avatarEmoji: string;
}

@Component({
  selector: 'q-child-tabs',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bar" role="tablist">
      @for (child of children(); track child.id) {
        <button
          type="button"
          role="tab"
          class="tab"
          [class.tab--on]="child.id === activeId()"
          [attr.aria-selected]="child.id === activeId()"
          (click)="selected.emit(child.id)"
        >
          <span class="emoji" aria-hidden="true">{{ child.avatarEmoji }}</span>
          <span>{{ child.name }}</span>
        </button>
      }
      @if (children().length === 0) {
        <span class="q-hint">{{ emptyKey() | q }}</span>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .bar {
        display: flex;
        gap: var(--q-space-2);
        overflow-x: auto;
        scrollbar-width: none;
        padding-block-end: 2px;
      }
      .tab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex: none;
        padding: 8px 14px;
        border-radius: var(--q-radius-pill);
        border: 1.5px solid var(--q-border);
        background: var(--q-surface);
        color: var(--q-text-secondary);
        font-size: var(--q-size-sm);
        font-weight: 800;
        cursor: pointer;
        transition:
          background-color var(--q-transition),
          border-color var(--q-transition),
          color var(--q-transition);
      }
      .tab:hover {
        border-color: var(--q-primary-light);
      }
      .tab--on {
        background: var(--q-primary);
        border-color: var(--q-primary);
        color: var(--q-text-on-primary);
        box-shadow: var(--q-shadow-button);
      }
      .emoji {
        font-size: 16px;
        line-height: 1;
      }
    `,
  ],
})
export class QChildTabs {
  readonly children = input.required<readonly ChildTab[]>();
  readonly activeId = input<string | null>(null);
  /** Kept in the caller's template so no screen invents its own copy. */
  readonly emptyKey = input<LocaleKey>('parent_dashboard.moments_pick_child');

  @Output() readonly selected = new EventEmitter<string>();
}
