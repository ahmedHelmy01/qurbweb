import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QNotificationCard } from '../../shared/notifications/notification-card';
import { ChildFeedStore } from '../data/notifications.store';

/**
 * `child_notifications_screen.dart`: what the family sent this child, with the
 * unread count beside the title. An empty answer is a real answer — nothing is
 * invented on the device.
 */
@Component({
  selector: 'q-child-notifications-screen',
  imports: [TranslatePipe, QNotificationCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      <header class="head">
        <h1>
          {{ LocaleKeys.childApp.navNotifications | q }}
          @if (store.unread() > 0) {
            <span class="badge">{{ store.unread() }}</span>
          }
        </h1>
        <p class="q-muted">{{ LocaleKeys.childApp.notificationsFromFamily | q }}</p>
      </header>

      @if (store.error(); as message) {
        <div class="q-stack">
          <p class="q-banner q-banner--error">{{ message }}</p>
          <button type="button" class="q-btn q-btn--outline" (click)="store.load(true)">
            {{ LocaleKeys.common.retry | q }}
          </button>
        </div>
      } @else if (store.loading()) {
        <div class="q-card q-skeleton" aria-hidden="true"></div>
        <div class="q-card q-skeleton" aria-hidden="true"></div>
        <div class="q-card q-skeleton" aria-hidden="true"></div>
      } @else if (store.items().length === 0) {
        <div class="q-card q-empty">
          <span class="q-empty__emoji" aria-hidden="true">🔔</span>
          <span>{{ LocaleKeys.childApp.notificationsEmpty | q }}</span>
        </div>
      } @else {
        <div class="q-stack">
          @for (item of store.items(); track item.id) {
            <q-notification-card
              [item]="item"
              [fallbackTitle]="LocaleKeys.childApp.notificationsDefaultTitle"
              (opened)="store.markRead($event)"
            />
          }
        </div>
      }
    </main>
  `,
  styles: [
    `
      .head h1 {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        margin: 0;
        font-size: var(--q-size-2xl);
        font-weight: 900;
      }
      .badge {
        padding: 2px 10px;
        border-radius: var(--q-radius-pill);
        background: var(--q-error);
        color: var(--q-text-on-primary);
        font-size: var(--q-size-xs);
        font-weight: 800;
      }
      .head p {
        margin: 4px 0 0;
      }
    `,
  ],
})
export default class ChildNotificationsScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly store = inject(ChildFeedStore);

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }
}
