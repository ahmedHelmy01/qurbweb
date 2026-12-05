import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { QBackBar } from '../../../ui/back-bar';
import { QNavRail, QRailItem } from '../../../ui/nav-rail';

/**
 * `parent_shell.dart`: the stops of the parent app, gathered into the three
 * sections the deck draws. Each one stays alive in the URL so it is
 * deep-linkable instead of an `IndexedStack` page index.
 */
const FOLLOW = LocaleKeys.nav.groupFollow;
const FAMILY = LocaleKeys.nav.groupFamily;
const ACCOUNT = LocaleKeys.nav.groupAccount;

const STOPS: readonly QRailItem[] = [
  { path: '.', icon: 'home', label: LocaleKeys.common.home, group: FOLLOW },
  { path: 'locations', icon: 'location', label: LocaleKeys.parentNav.locations, group: FOLLOW },
  { path: 'checklist', icon: 'check-circle', label: LocaleKeys.parentNav.checklist, group: FOLLOW },
  { path: 'reports', icon: 'chart', label: LocaleKeys.common.reports, group: FOLLOW },
  { path: 'hifz', icon: 'book', label: LocaleKeys.parentNav.hifz, group: FAMILY },
  { path: 'sessions', icon: 'timer', label: LocaleKeys.parentStudy.sessionsSection, group: FAMILY },
  { path: 'wallet', icon: 'wallet', label: LocaleKeys.parentWallet.title, group: FAMILY },
  {
    path: 'rewards',
    icon: 'gift',
    label: LocaleKeys.parentChildren.rewardsSectionTitle,
    group: FAMILY,
  },
  { path: 'children', icon: 'people', label: LocaleKeys.parentChildren.manageTitle, group: FAMILY },
  { path: 'chat', icon: 'chat', label: LocaleKeys.chat.title, group: FAMILY },
  {
    path: 'notifications',
    icon: 'notifications',
    label: LocaleKeys.common.notifications,
    group: ACCOUNT,
  },
  { path: 'settings', icon: 'settings', label: LocaleKeys.common.settings, group: ACCOUNT },
];

@Component({
  selector: 'q-parent-shell',
  imports: [RouterOutlet, QBackBar, QNavRail],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">
      <q-nav-rail [stops]="stops" [tagline]="roleTag" />
      <main class="body">
        <q-back-bar backHref="/parent" />
        <router-outlet />
      </main>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .shell {
        display: flex;
        align-items: flex-start;
        min-block-size: 100dvh;
      }
      .body {
        flex: 1;
        min-width: 0;
      }
      @media (max-width: 820px) {
        .body {
          padding-block-end: 84px;
        }
      }
    `,
  ],
})
export default class ParentShell {
  protected readonly stops = STOPS;
  protected readonly roleTag = LocaleKeys.account.roleParent;
}
