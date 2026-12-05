import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';
import { ChildTask } from '../data/child.models';

/**
 * `ChildHomeTasksBody` + `TaskRow`: today's task instances from
 * `GET /child/checklist`. A done row is not tappable — completing is one-way,
 * and the server stays the only writer of the flag.
 */
@Component({
  selector: 'q-child-tasks',
  imports: [TranslatePipe, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!loaded()) {
      <p class="q-hint">{{ LocaleKeys.childApp.homeTasksLoading | q }}</p>
    } @else if (tasks().length === 0) {
      <p class="q-hint">{{ LocaleKeys.childApp.homeTasksEmpty | q }}</p>
    } @else {
      <div class="list">
        @for (task of tasks(); track task.id) {
          <button
            type="button"
            class="q-card row"
            [class.row--done]="task.isDone"
            [disabled]="task.isDone || busyId() === task.id"
            (click)="complete.emit(task.id)"
          >
            <span class="emoji" aria-hidden="true">{{ task.emoji || '🎯' }}</span>
            <span class="title">{{ task.title }}</span>
            @if (task.points) {
              <span class="points">
                {{ LocaleKeys.parentDashboard.pointsLabel | q: { points: task.points } }}
              </span>
            }
            <q-icon
              [name]="task.isDone ? 'check-circle' : 'add'"
              [size]="18"
              [class.done]="task.isDone"
            />
          </button>
        }
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .list {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
      .row {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        padding-inline: var(--q-space-3);
        padding-block: 10px;
        border: 1px solid color-mix(in srgb, var(--q-primary) 8%, transparent);
        background: var(--q-surface);
        color: var(--q-text);
        font: inherit;
        text-align: start;
        cursor: pointer;
      }
      .row:disabled {
        cursor: default;
      }
      .title {
        flex: 1;
        min-width: 0;
        font-size: var(--q-size-sm);
        font-weight: 600;
      }
      .row--done .title {
        text-decoration: line-through;
        color: var(--q-text-hint);
      }
      .row--done q-icon,
      .done {
        color: var(--q-success);
      }
      .points {
        flex: none;
        color: var(--q-accent);
        font-size: var(--q-size-xs);
        font-weight: 800;
      }
    `,
  ],
})
export class QChildTasks {
  protected readonly LocaleKeys = LocaleKeys;

  readonly tasks = input<readonly ChildTask[]>([]);
  /** False while the checklist call is still in the air. */
  readonly loaded = input(false);
  readonly busyId = input<string | null>(null);

  @Output() readonly complete = new EventEmitter<string>();
}
