import { Injectable, computed, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { ParentRepository } from './parent.repository';
import { FeedStoreBase } from '../../shared/notifications/feed-base';

/**
 * The family feed: the home tab shows the recent slice, the notifications page
 * shows all of it, and Flutter keeps the same feed in a provider both screens
 * watch. The list state itself lives in `FeedStoreBase`; what is parent-only is
 * the single `POST /notifications/read-all`.
 */
@Injectable({ providedIn: 'root' })
export class ParentFeedStore extends FeedStoreBase {
  private readonly repository = inject(ParentRepository);

  protected readonly markFailure = LocaleKeys.parentDashboard.errMarkRead;
  readonly canMarkAll = computed(() => this.unread() > 0 && !this.loading());

  protected download() {
    return this.repository.notifications();
  }

  protected uploadRead(id: string) {
    return this.repository.markNotificationRead(id);
  }

  async markAll(): Promise<void> {
    if (!this.canMarkAll()) return;
    const ids = this.items()
      .filter((item) => !item.isRead)
      .map((item) => item.id);
    this.setRead(ids, true);
    const result = await this.repository.markAllNotificationsRead();
    if (!result.ok) {
      this.setRead(ids, false);
      this.fail(result.error.message);
    }
  }
}
