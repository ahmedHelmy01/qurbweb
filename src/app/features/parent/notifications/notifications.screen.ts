import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QErrorBox } from '../../../ui/error-box';
import { QPageHeader } from '../../../ui/page-header';
import { ParentFeedStore } from '../data/feed.store';
import { QFilterChips } from '../../shared/notifications/filter-chips';
import { QNotificationCard } from '../../shared/notifications/notification-card';
import { NOTIFICATION_FILTERS, filterKeyOf } from '../../shared/notifications/notification-mappers';

/**
 * `parent_notifications_screen.dart`: the whole family feed from
 * `GET /api/v1/notifications`, filtered by category, with the unread pill that
 * posts `POST /notifications/read-all`. One list source — the home feed reads
 * the same endpoint, so marking here is reflected there on next load.
 */
@Component({
  selector: 'q-notifications-screen',
  imports: [TranslatePipe, QPageHeader, QErrorBox, QFilterChips, QNotificationCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      <q-page-header [title]="LocaleKeys.common.notifications | q">
        <button type="button" class="pill" [disabled]="!feed.canMarkAll()" (click)="feed.markAll()">
          {{ pill() }}
        </button>
      </q-page-header>

      <q-filter-chips [keys]="filters" [selected]="filter()" (changed)="setFilter($event)" />

      @if (feed.error(); as message) {
        <q-error-box [text]="message" />
      }

      @if (feed.loading()) {
        <div class="q-card q-skeleton" aria-hidden="true"></div>
        <div class="q-card q-skeleton" aria-hidden="true"></div>
        <div class="q-card q-skeleton" aria-hidden="true"></div>
      } @else if (visible().length === 0) {
        <div class="q-card q-empty">
          <span class="q-empty__emoji" aria-hidden="true">💤</span>
          <span>{{ emptyKey() | q }}</span>
        </div>
      } @else {
        <div class="q-stack">
          @for (item of visible(); track item.id) {
            <q-notification-card [item]="item" (opened)="feed.markRead($event)" />
          }
        </div>
      }
    </main>
  `,
  styles: [
    `
      .pill {
        flex: none;
        border: none;
        background: color-mix(in srgb, var(--q-primary) 10%, transparent);
        color: var(--q-primary);
        border-radius: var(--q-radius-pill);
        padding: 6px 13px;
        font: inherit;
        font-size: var(--q-size-xs);
        font-weight: 800;
        cursor: pointer;
      }
      .pill:disabled {
        color: var(--q-text-hint);
        background: var(--q-field-fill);
        cursor: default;
      }
      .q-skeleton {
        min-height: 78px;
      }
    `,
  ],
})
export default class NotificationsScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly filters = NOTIFICATION_FILTERS;

  private readonly i18n = inject(I18nService);
  protected readonly feed = inject(ParentFeedStore);

  /** Stable filter id, never the translated label — survives a language switch. */
  protected readonly filter = signal('all');

  protected readonly visible = computed(() => {
    const key = this.filter();
    const items = this.feed.items();
    return key === 'all' ? items : items.filter((item) => filterKeyOf(item.category) === key);
  });

  /** `no_new` when the badge is empty, the count when it is not. */
  protected readonly pill = computed(() =>
    this.feed.unread() > 0
      ? this.i18n.t(LocaleKeys.parentNotifications.unreadMarkAll, { count: this.feed.unread() })
      : this.i18n.t(LocaleKeys.parentNotifications.noNew),
  );

  protected readonly emptyKey = computed<LocaleKey>(() =>
    this.feed.items().length === 0
      ? LocaleKeys.parentNotifications.empty
      : LocaleKeys.parentNotifications.emptyCategory,
  );

  async ngOnInit(): Promise<void> {
    await this.feed.load();
  }

  setFilter(key: string): void {
    this.filter.set(key);
  }
}
