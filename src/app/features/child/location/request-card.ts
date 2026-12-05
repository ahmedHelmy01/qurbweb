import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  inject,
  input,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { timeAgo } from '../../../core/i18n/time-ago';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';
import { ChildLocationRequest } from '../data/child.models';

/**
 * `ChildLocationRequestCard`: «{who} عايز يعرف مكانك». The name is the server's,
 * with «بابا» only as the copy for a request that arrived without one.
 */
@Component({
  selector: 'q-child-request-card',
  imports: [TranslatePipe, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card card">
      <p class="head">
        <span aria-hidden="true">📍</span>
        <strong>{{ LocaleKeys.childApp.locRequestTitle | q: { who: who() } }}</strong>
      </p>
      <p class="when">
        @if (request().createdAt) {
          {{ LocaleKeys.childApp.locRequestSendNowAgo | q: { time: when() } }}
        } @else {
          {{ LocaleKeys.childApp.locRequestSendNow | q }}
        }
      </p>
      <button type="button" class="q-btn q-btn--block" [disabled]="busy()" (click)="answer.emit()">
        <q-icon [name]="busy() ? 'refresh' : 'my-location'" [size]="16" />
        <span>
          {{
            (busy() ? LocaleKeys.childApp.locRequestSending : LocaleKeys.childApp.locRequestSendBtn)
              | q
          }}
        </span>
      </button>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .card {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
        padding: var(--q-space-4);
        border: 1px solid color-mix(in srgb, var(--q-primary) 25%, transparent);
        background: color-mix(in srgb, var(--q-primary) 8%, transparent);
      }
      .head {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        margin: 0;
        font-size: var(--q-size-md);
      }
      .when {
        margin: 0;
        font-size: var(--q-size-sm);
        color: var(--q-text-secondary);
      }
    `,
  ],
})
export class QChildRequestCard {
  protected readonly LocaleKeys = LocaleKeys;
  private readonly i18n = inject(I18nService);

  readonly request = input.required<ChildLocationRequest>();
  readonly busy = input(false);

  @Output() readonly answer = new EventEmitter<void>();

  protected readonly who = () =>
    this.request().parentName || this.i18n.t(LocaleKeys.childApp.locRequestDad);

  protected when(): string {
    return timeAgo(this.request().createdAt, this.i18n);
  }
}
