import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, inject, input } from '@angular/core';
import { timeAgo } from '../../../core/i18n/time-ago';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FeedRow } from '../../shared/notifications/notification.models';

/**
 * The activity list the Flutter home shows under `parent_home.activity_section`
 * and the notifications screen re-uses: unread rows are tinted, tapping one
 * marks it read through the caller.
 */
@Component({
  selector: 'q-activity-feed',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (unreadCount() > 0) {
      <button type="button" class="mark" (click)="readAll.emit()">
        {{ LocaleKeys.parentNotifications.unreadMarkAll | q: { count: unreadCount() } }}
      </button>
    }

    @if (items().length === 0) {
      <div class="q-card q-empty">
        <span class="q-empty__emoji" aria-hidden="true">💤</span>
        <span>{{ emptyKey() | q }}</span>
      </div>
    }

    <ul class="list">
      @for (item of items(); track item.id) {
        <li>
          <button
            type="button"
            class="q-card row"
            [class.row--new]="!item.isRead"
            (click)="opened.emit(item.id)"
          >
            <span class="dot" aria-hidden="true"></span>
            <span class="lines">
              <strong>{{ item.title }}</strong>
              <span class="q-muted">{{ item.body }}</span>
              <span class="when">{{ when(item.createdAt) }}</span>
            </span>
          </button>
        </li>
      }
    </ul>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
      .row {
        display: flex;
        align-items: flex-start;
        gap: var(--q-space-2);
        inline-size: 100%;
        text-align: start;
        border: none;
        cursor: pointer;
        font: inherit;
        color: inherit;
        padding-block: var(--q-space-3);
      }
      .dot {
        margin-block-start: 6px;
        inline-size: 8px;
        block-size: 8px;
        border-radius: 50%;
        background: var(--q-border);
        flex: none;
      }
      .row--new {
        background: color-mix(in srgb, var(--q-primary-light) 60%, var(--q-surface));
      }
      .row--new .dot {
        background: var(--q-primary);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        font-size: var(--q-size-sm);
        font-weight: 900;
      }
      .lines span {
        font-size: var(--q-size-sm);
      }
      .when {
        color: var(--q-text-hint);
        font-size: var(--q-size-xs);
      }
      .mark {
        border: none;
        background: transparent;
        color: var(--q-primary);
        font: inherit;
        font-size: var(--q-size-sm);
        font-weight: 800;
        cursor: pointer;
        padding: 4px 0 var(--q-space-2);
      }
    `,
  ],
})
export class QActivityFeed {
  private readonly i18n = inject(I18nService);

  readonly items = input<readonly FeedRow[]>([]);
  readonly emptyKey = input<LocaleKey>(LocaleKeys.parentDashboard.activityEmpty);

  protected readonly LocaleKeys = LocaleKeys;
  protected readonly unreadCount = computed(
    () => this.items().filter((item) => !item.isRead).length,
  );

  protected readonly when = (iso: string | null): string => timeAgo(iso, this.i18n);

  @Output() readonly opened = new EventEmitter<string>();
  @Output() readonly readAll = new EventEmitter<void>();
}
