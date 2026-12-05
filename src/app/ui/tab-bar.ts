import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LocaleKey } from '../core/i18n/locale-keys';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { QIcon } from './icon';

export interface QTabItem {
  /** Route under the shell; `''` is the default tab. */
  readonly path: string;
  readonly icon: string;
  readonly label: LocaleKey;
}

/**
 * The Flutter `_ParentNavBar` / child nav as a web component: animated pill
 * tiles, icon above a 10px label, selected tint at 10% of the flavor primary.
 * Colors come from the flavor tokens, so the same bar is blue for the parent
 * app and teal for the child app.
 */
@Component({
  selector: 'q-tab-bar',
  imports: [RouterLink, RouterLinkActive, QIcon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="bar" aria-label="tabs">
      @for (tab of tabs(); track tab.path) {
        <a
          class="tile"
          [routerLink]="tab.path"
          routerLinkActive
          #active="routerLinkActive"
          [routerLinkActiveOptions]="{ exact: tab.path === '' }"
          [class.tile--on]="active.isActive"
          [attr.aria-current]="active.isActive ? 'page' : null"
        >
          <q-icon [name]="tab.icon" [size]="22" />
          <span>{{ tab.label | q }}</span>
        </a>
      }
    </nav>
  `,
  styles: [
    `
      :host {
        position: sticky;
        inset-block-end: 0;
        z-index: 5;
        display: block;
        background: var(--q-nav-background);
        border-block-start: 0.5px solid var(--q-border);
        box-shadow: 0 -6px 24px color-mix(in srgb, var(--q-primary) 10%, transparent);
      }
      .bar {
        display: flex;
        align-items: flex-end;
        justify-content: space-around;
        gap: 2px;
        padding: 8px 4px calc(8px + env(safe-area-inset-bottom));
      }
      .tile {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        padding: 6px 8px;
        border-radius: 14px;
        color: var(--q-nav-unselected);
        font-size: 10px;
        font-weight: 600;
        text-decoration: none;
        transition:
          background-color 220ms ease,
          color 220ms ease,
          padding 220ms ease;
      }
      .tile--on {
        padding-inline: 10px;
        background: color-mix(in srgb, var(--q-nav-selected) 10%, transparent);
        color: var(--q-nav-selected);
        font-weight: 800;
      }
      .tile--on q-icon {
        animation: q-tab-pop 220ms ease;
      }
      @keyframes q-tab-pop {
        from {
          transform: scale(0.82);
        }
        to {
          transform: scale(1);
        }
      }
    `,
  ],
})
export class QTabBar {
  readonly tabs = input.required<readonly QTabItem[]>();
}
