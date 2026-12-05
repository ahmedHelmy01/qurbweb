import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { FeedStoreBase } from '../../shared/notifications/feed-base';
import { ChildRepository } from './child.repository';

/**
 * The child's own feed from `GET /child/notifications`. There is no local
 * mirror and no starter set — the read POST is the only write, so the list
 * state stays in `FeedStoreBase` and nothing else is added here.
 */
@Injectable({ providedIn: 'root' })
export class ChildFeedStore extends FeedStoreBase {
  private readonly repository = inject(ChildRepository);

  protected readonly markFailure = LocaleKeys.childApp.errMarkRead;

  protected download() {
    return this.repository.notifications();
  }

  protected uploadRead(id: string) {
    return this.repository.markNotificationRead(id);
  }
}
