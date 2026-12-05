import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { SportSchedule } from '../data/sessions.parsers';

/**
 * `ManageSportScheduleSection`'s row: the sport and the child it belongs to, the
 * days the server lists, the time pill and the delete. Everything on it is what
 * `GET /sport-schedules` answered — the day wording included.
 */
@Component({
  selector: 'q-schedule-row',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="q-card row">
      <span class="mark" aria-hidden="true">{{ row().emoji || '⚽' }}</span>
      <div class="lines">
        <strong>
          {{ row().sport }}
          @if (row().childName) {
            · {{ row().childName }}
          }
        </strong>
        @if (row().days) {
          <span class="days">{{ row().days }}</span>
        }
      </div>
      @if (row().time) {
        <span class="when">{{ row().time }}</span>
      }
      <button
        type="button"
        class="del"
        [attr.aria-label]="LocaleKeys.common.delete | q"
        (click)="removed.emit()"
      >
        ✕
      </button>
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .row {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto auto;
        align-items: center;
        gap: var(--q-space-3);
      }
      .mark {
        display: grid;
        place-items: center;
        inline-size: 44px;
        block-size: 44px;
        border-radius: var(--q-radius);
        background: var(--q-primary-light);
        font-size: var(--q-size-xl);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      strong {
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
      }
      .days {
        font-size: var(--q-size-xs);
        color: var(--q-text-secondary);
        overflow-wrap: anywhere;
      }
      .when {
        padding: 5px 10px;
        border-radius: var(--q-radius-pill);
        background: var(--q-primary-light);
        color: var(--q-primary);
        font-size: var(--q-size-xs);
        font-weight: 800;
      }
      .del {
        border: none;
        background: transparent;
        color: var(--q-error);
        font-size: var(--q-size-md);
        cursor: pointer;
        padding: 4px 8px;
      }
    `,
  ],
})
export class QScheduleRow {
  protected readonly LocaleKeys = LocaleKeys;

  readonly row = input.required<SportSchedule>();

  @Output() readonly removed = new EventEmitter<void>();
}
