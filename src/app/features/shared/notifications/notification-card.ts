import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  computed,
  inject,
  input,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { timeAgo } from '../../../core/i18n/time-ago';
import { LocaleKey } from '../../../core/i18n/locale-keys';
import { FeedRow } from './notification.models';
import { colorFor, emojiFor } from './notification-mappers';

/**
 * `parent_notification_card.dart`: the accent comes from the notification's own
 * category, and an unread row is tinted with it. Tapping reports the id so the
 * caller decides whether the server is told.
 */
@Component({
  selector: 'q-notification-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="card"
      [class.card--new]="!item().isRead"
      [style.--q-accent]="accent()"
      (click)="opened.emit(item().id)"
    >
      <span class="mark" aria-hidden="true">{{ emoji() }}</span>
      <span class="lines">
        <span class="head">
          <strong>{{ title() }}</strong>
          @if (!item().isRead) {
            <span class="dot" aria-hidden="true"></span>
          }
        </span>
        <span class="body">{{ item().body }}</span>
        <span class="when">{{ when() }}</span>
      </span>
    </button>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .card {
        display: flex;
        align-items: flex-start;
        gap: var(--q-space-3);
        inline-size: 100%;
        text-align: start;
        border: 1px solid var(--q-border);
        background: var(--q-surface);
        border-radius: var(--q-radius);
        padding: var(--q-space-4);
        font: inherit;
        color: inherit;
        cursor: pointer;
        box-shadow: var(--q-shadow-card);
        transition:
          border-color var(--q-transition),
          background var(--q-transition);
      }
      .card--new {
        border-color: color-mix(in srgb, var(--q-accent) 25%, transparent);
        background: color-mix(in srgb, var(--q-accent) 6%, var(--q-surface));
      }
      .mark {
        display: grid;
        place-items: center;
        flex: none;
        inline-size: 46px;
        block-size: 46px;
        border-radius: var(--q-radius-sm);
        background: color-mix(in srgb, var(--q-accent) 12%, transparent);
        font-size: 22px;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
      }
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--q-space-2);
      }
      .head strong {
        font-size: var(--q-size-sm);
        font-weight: 800;
      }
      .dot {
        flex: none;
        inline-size: 8px;
        block-size: 8px;
        border-radius: 50%;
        background: var(--q-accent);
      }
      .body {
        font-size: var(--q-size-xs);
        color: var(--q-text-secondary);
      }
      .when {
        font-size: var(--q-size-xs);
        color: var(--q-text-hint);
      }
    `,
  ],
})
export class QNotificationCard {
  private readonly i18n = inject(I18nService);

  readonly item = input.required<FeedRow>();
  /** `child_notifications_screen`: a row with no title borrows the feed's own copy. */
  readonly fallbackTitle = input<LocaleKey | null>(null);

  protected readonly title = computed(() => {
    const text = this.item().title;
    const fallback = this.fallbackTitle();
    return text === '' && fallback !== null ? this.i18n.t(fallback) : text;
  });

  protected readonly emoji = computed(() => emojiFor(this.item().category));
  protected readonly accent = computed(() => colorFor(this.item().category));
  protected readonly when = computed(() => timeAgo(this.item().createdAt, this.i18n));

  @Output() readonly opened = new EventEmitter<string>();
}
