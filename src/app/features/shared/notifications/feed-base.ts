import { computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey } from '../../../core/i18n/locale-keys';
import { ApiResult } from '../../../core/network/api-result';
import { resolveMessage } from '../../../core/network/error-mapper';
import { FeedRow } from './notification.models';

/**
 * The feed both flavors read: one list, the unread count derived from it, and
 * the read POST. The parent's home + notifications page and the child's
 * notifications tab all watch the same rows, so the state lives once here and
 * each flavor only says where its rows come from.
 */
export abstract class FeedStoreBase {
  protected readonly i18n = inject(I18nService);

  readonly items = signal<readonly FeedRow[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly unread = computed(() => this.items().filter((row) => !row.isRead).length);

  private inflight: Promise<void> | null = null;

  /** `GET /notifications` for the parent, `GET /child/notifications` for the child. */
  protected abstract download(): Promise<ApiResult<readonly FeedRow[]>>;
  protected abstract uploadRead(id: string): Promise<ApiResult<unknown>>;
  /** The copy the Flutter app shows when the read call said nothing. */
  protected abstract readonly markFailure: LocaleKey;

  load(force = false): Promise<void> {
    if (!force && this.inflight) return this.inflight;
    if (!force && this.items().length > 0) return Promise.resolve();
    const request = this.fetch().finally(() => {
      if (this.inflight === request) this.inflight = null;
    });
    this.inflight = request;
    return request;
  }

  /** The unread flag is the server's; the row flips in-flight and reverts on failure. */
  async markRead(id: string): Promise<void> {
    const row = this.items().find((item) => item.id === id);
    if (row === undefined || row.isRead) return;
    this.setRead([id], true);
    const result = await this.uploadRead(id);
    if (!result.ok) {
      this.setRead([id], false);
      this.fail(result.error.message);
    }
  }

  protected async fetch(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const result = await this.download();
    if (result.ok) this.items.set(result.data);
    else this.fail(result.error.message);
    this.loading.set(false);
  }

  protected setRead(ids: readonly string[], isRead: boolean): void {
    this.items.update((list) =>
      list.map((row) => (ids.includes(row.id) ? { ...row, isRead } : row)),
    );
  }

  protected fail(message: string | null): void {
    this.error.set(resolveMessage(message || this.i18n.t(this.markFailure), this.i18n));
  }
}
