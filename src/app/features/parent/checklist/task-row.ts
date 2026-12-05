import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';
import { TaskRow } from '../data/parent.models';

/** The `parent_tasks.recurrence_*` label for the four server recurrence values. */
const RECURRENCE = {
  daily: LocaleKeys.parentTasks.recurrenceDaily,
  weekly: LocaleKeys.parentTasks.recurrenceWeekly,
  monthly: LocaleKeys.parentTasks.recurrenceMonthly,
  once: LocaleKeys.parentTasks.recurrenceOnce,
} as const;

/**
 * One task of `parent_checklist.tasks_section`. The parent reads the server's
 * done state — completing a task is the child's own check-in — and the trailing
 * button deletes the assignment.
 */
@Component({
  selector: 'q-task-row',
  imports: [TranslatePipe, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card row" [class.row--done]="task().done">
      <div class="main">
        <span class="box" aria-hidden="true">
          @if (task().done) {
            <q-icon name="check-circle" [size]="22" />
          } @else {
            <span class="emoji">{{ task().iconEmoji || '⭐' }}</span>
          }
        </span>
        <span class="lines">
          <strong>{{ task().title }}</strong>
          @if (task().details) {
            <span class="q-muted">{{ task().details }}</span>
          }
          <span class="meta">
            @if (task().dueTime) {
              <span>{{ task().dueTime }}</span>
            }
            @if (recurrence(); as key) {
              <span>{{ key | q }}</span>
            }
            @if (task().points > 0) {
              <span class="points">
                {{ LocaleKeys.parentDashboard.pointsLabel | q: { points: task().points } }}
              </span>
            }
          </span>
        </span>
      </div>

      <button type="button" class="trash" [attr.aria-label]="trashLabel | q" (click)="remove.emit()">
        <q-icon name="close" [size]="18" />
      </button>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .row {
        display: flex;
        align-items: stretch;
        gap: var(--q-space-1);
        padding-inline: var(--q-space-3);
        padding-block: var(--q-space-2);
      }
      .main {
        display: flex;
        align-items: flex-start;
        gap: var(--q-space-3);
        flex: 1;
        min-width: 0;
      }
      .box {
        flex: none;
        display: grid;
        place-items: center;
        inline-size: 30px;
        block-size: 30px;
        color: var(--q-primary);
      }
      .emoji {
        font-size: 20px;
        line-height: 1;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        font-size: var(--q-size-md);
        font-weight: 800;
      }
      .lines span {
        font-size: var(--q-size-sm);
      }
      .row--done strong {
        text-decoration: line-through;
        color: var(--q-text-hint);
      }
      .row--done .box {
        color: var(--q-success);
      }
      .meta {
        display: flex;
        flex-wrap: wrap;
        gap: var(--q-space-2);
        color: var(--q-text-hint);
        font-size: var(--q-size-xs) !important;
        font-weight: 700;
      }
      .points {
        color: var(--q-accent);
      }
      .trash {
        align-self: center;
        flex: none;
        display: grid;
        place-items: center;
        inline-size: 32px;
        block-size: 32px;
        border: none;
        border-radius: 50%;
        background: var(--q-field-fill);
        color: var(--q-error);
        cursor: pointer;
      }
    `,
  ],
})
export class QTaskRow {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly trashLabel = LocaleKeys.parentChecklist.deleteTaskTitle;

  readonly task = input.required<TaskRow>();

  @Output() readonly remove = new EventEmitter<void>();

  protected recurrence() {
    return RECURRENCE[this.task().recurrence as keyof typeof RECURRENCE] ?? null;
  }
}
