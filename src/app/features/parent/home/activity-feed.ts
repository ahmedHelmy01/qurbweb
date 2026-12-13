import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, inject, input } from '@angular/core';
import { timeAgo } from '../../../core/i18n/time-ago';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FeedRow } from '../../shared/notifications/notification.models';

/**
 * The activity list the Flutter home shows under `parent_home.activity_section`:
 * unread rows are tinted, tapping one marks it read through the caller.
 */
@Component({
  selector: 'q-activity-feed',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (items().length === 0) {
      <div class="q-card q-empty">
        <span class="q-empty__emoji" aria-hidden="true">💤</span>
        <span>{{ emptyKey() | q }}</span>
      </div>
    } @else {
      <div class="q-card feed-card">
        @if (unreadCount() > 0) {
          <div class="feed-bar">
            <span class="unread-badge">{{ unreadCount() }}</span>
            <button type="button" class="mark" (click)="readAll.emit()">
              {{ LocaleKeys.parentNotifications.unreadMarkAll | q: { count: unreadCount() } }}
            </button>
          </div>
        }

        <ul class="list">
          @for (item of items(); track item.id; let i = $index) {
            <li>
              <button
                type="button"
                class="row"
                [class.row--new]="!item.isRead"
                (click)="opened.emit(item.id)"
              >
                <span class="badge-ico" [attr.data-tone]="i % 4" aria-hidden="true">
                  {{ iconFor(item.category) }}
                </span>
                <span class="lines">
                  <strong>{{ item.title }}</strong>
                  @if (item.body) {
                    <span class="body">{{ item.body }}</span>
                  }
                </span>
                <span class="meta">
                  <span class="when">{{ when(item.createdAt) }}</span>
                  @if (!item.isRead) {
                    <span class="dot" aria-hidden="true"></span>
                  }
                </span>
              </button>
            </li>
          }
        </ul>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .feed-card {
        padding: 0;
        overflow: hidden;
        border: 1px solid color-mix(in srgb, var(--q-border) 75%, transparent);
      }
      .feed-bar {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        padding: 10px var(--q-space-4);
        border-block-end: 1px solid color-mix(in srgb, var(--q-border) 65%, transparent);
        background: color-mix(in srgb, var(--q-primary-light) 35%, var(--q-surface));
      }
      .unread-badge {
        display: inline-grid;
        place-items: center;
        min-inline-size: 22px;
        block-size: 22px;
        padding-inline: 6px;
        border-radius: var(--q-radius-pill);
        background: var(--q-primary);
        color: #fff;
        font-size: 11px;
        font-weight: 900;
      }
      .mark {
        border: none;
        background: transparent;
        color: var(--q-primary);
        font: inherit;
        font-size: var(--q-size-xs);
        font-weight: 800;
        cursor: pointer;
        padding: 2px 6px;
        border-radius: var(--q-radius-sm);
      }
      .mark:hover {
        background: color-mix(in srgb, var(--q-primary) 10%, transparent);
      }
      .list {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .list li + li {
        border-block-start: 1px solid color-mix(in srgb, var(--q-border) 60%, transparent);
      }
      .row {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        inline-size: 100%;
        text-align: start;
        background: transparent;
        border: none;
        cursor: pointer;
        font: inherit;
        color: inherit;
        padding: 12px var(--q-space-4);
        transition: background var(--q-transition);
      }
      .row:hover {
        background: color-mix(in srgb, var(--q-primary-light) 32%, var(--q-surface));
      }
      .row--new {
        background: color-mix(in srgb, var(--q-primary-light) 45%, var(--q-surface));
      }
      .badge-ico {
        display: grid;
        place-items: center;
        inline-size: 38px;
        block-size: 38px;
        border-radius: 12px;
        font-size: 17px;
        flex: none;
        background: color-mix(in srgb, var(--q-primary) 11%, transparent);
      }
      .badge-ico[data-tone='0'] {
        background: color-mix(in srgb, var(--q-success) 13%, transparent);
      }
      .badge-ico[data-tone='1'] {
        background: color-mix(in srgb, var(--q-info) 13%, transparent);
      }
      .badge-ico[data-tone='2'] {
        background: color-mix(in srgb, var(--q-secondary) 16%, transparent);
      }
      .badge-ico[data-tone='3'] {
        background: color-mix(in srgb, #8b5cf6 13%, transparent);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }
      .lines strong {
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .body {
        font-size: var(--q-size-xs);
        color: var(--q-text-secondary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .meta {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 5px;
        flex: none;
      }
      .when {
        color: var(--q-text-hint);
        font-size: 11.5px;
        font-weight: 600;
        white-space: nowrap;
      }
      .dot {
        inline-size: 7px;
        block-size: 7px;
        border-radius: 50%;
        background: var(--q-primary);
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

  protected iconFor(category: string | null): string {
    switch (category) {
      case 'wallet':
        return '💰';
      case 'prayer':
      case 'prayers':
        return '🕌';
      case 'hifz':
      case 'memorization':
        return '📖';
      case 'study':
        return '📚';
      case 'sport':
      case 'sports':
        return '⚽';
      case 'location':
        return '📍';
      default:
        return '🔔';
    }
  }

  @Output() readonly opened = new EventEmitter<string>();
  @Output() readonly readAll = new EventEmitter<void>();
}
