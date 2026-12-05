import { ChangeDetectionStrategy, Component, HostListener, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { QBackBar } from '../../../ui/back-bar';
import { QNavRail, QRailItem } from '../../../ui/nav-rail';
import { ChildOutboxStore } from '../data/child-outbox.store';

/**
 * `child_shell.dart`: the stops of the child app. Flutter keeps them alive in an
 * `IndexedStack`; here each stop is its own URL so a child can be sent straight
 * to «موقعي», and the teal flavor is painted by the route's guard. Every stop
 * wears a Material glyph whose badge hue matches the subject of its screen.
 */
const TODAY = LocaleKeys.nav.groupToday;
const MINE = LocaleKeys.nav.groupMine;
const ACCOUNT = LocaleKeys.nav.groupAccount;

const STOPS: readonly QRailItem[] = [
  { path: '.', icon: 'home', label: LocaleKeys.common.home, group: TODAY },
  { path: 'hifz', icon: 'menu-book', label: LocaleKeys.childApp.hifzTitle, group: TODAY },
  { path: 'study', icon: 'school', label: LocaleKeys.childApp.studyTitle, group: TODAY },
  { path: 'sport', icon: 'sport', label: LocaleKeys.childApp.sportTitle, group: TODAY },
  { path: 'allowance', icon: 'wallet', label: LocaleKeys.childApp.allowanceTitle, group: MINE },
  { path: 'achievements', icon: 'trophy', label: LocaleKeys.childApp.achievementsTitle, group: MINE },
  { path: 'location', icon: 'location', label: LocaleKeys.childApp.navLocation, group: MINE },
  { path: 'chat', icon: 'chat', label: LocaleKeys.chat.title, group: MINE },
  {
    path: 'notifications',
    icon: 'notifications',
    label: LocaleKeys.childApp.navNotifications,
    group: ACCOUNT,
  },
  { path: 'settings', icon: 'settings', label: LocaleKeys.common.settings, group: ACCOUNT },
];

@Component({
  selector: 'q-child-shell',
  imports: [RouterOutlet, QBackBar, QNavRail],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">
      <q-nav-rail [stops]="stops" [tagline]="roleTag" />
      <main class="body">
        <q-back-bar backHref="/child" />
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
export default class ChildShell implements OnInit {
  protected readonly stops = STOPS;
  protected readonly roleTag = LocaleKeys.account.roleChild;

  private readonly outbox = inject(ChildOutboxStore);

  /** Logs the child wrote while offline go up as soon as the shell comes back. */
  ngOnInit(): void {
    void this.outbox.flush();
  }

  @HostListener('window:online')
  protected onOnline(): void {
    void this.outbox.flush();
  }
}
