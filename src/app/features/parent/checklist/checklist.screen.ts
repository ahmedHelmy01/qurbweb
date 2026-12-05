import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../core/network/error-mapper';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QChildTabs } from '../../../ui/child-tabs';
import { QErrorBox } from '../../../ui/error-box';
import { QSectionTitle } from '../../../ui/section-title';
import { ActiveChildStore } from '../data/active-child.store';
import { PrayerRow, TaskRow } from '../data/parent.models';
import { ParentRepository } from '../data/parent.repository';
import { QTaskRow } from './task-row';
import { QPrayerStrip } from '../../shared/prayers/prayer-strip';
import { PrayerTimesStore } from '../../shared/prayers/prayer-times.store';

/**
 * `parent_checklist_screen.dart`: the picked child's five prayers and today's
 * tasks, with the same done/remaining header the Flutter card shows. The parent
 * only reads the child's day — prayers and task completion are the child's own
 * check-in, and the parent assigns or removes the tasks. Counts come from the
 * checklist payload, never from a second client-side tally.
 */
@Component({
  selector: 'q-checklist-screen',
  imports: [TranslatePipe, QErrorBox, QChildTabs, QSectionTitle, QTaskRow, QPrayerStrip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      <header>
        <h1>{{ LocaleKeys.parentChecklist.title | q }}</h1>
        <p class="q-muted">{{ LocaleKeys.parentChecklist.subtitle | q }}</p>
      </header>

      @if (error(); as message) {
        <q-error-box [text]="message" />
      }

      <q-child-tabs
        [children]="childList()"
        [activeId]="activeChildId()"
        (selected)="select($event)"
      />

      <div class="q-card tally">
        <span class="ok">{{ LocaleKeys.parentChecklist.done | q: { count: done() } }}</span>
        <span class="gap"></span>
        <span class="rest">{{
          LocaleKeys.parentChecklist.remaining | q: { count: remaining() }
        }}</span>
      </div>

      <section class="q-stack">
        <q-section-title
          [title]="LocaleKeys.parentChecklist.prayersChild | q: { name: activeChildName() }"
          [sub]="LocaleKeys.parentHome.ofSeven | q"
        />
        <q-prayer-strip
          [prayers]="prayers()"
          [times]="prayerTimes.times()"
          [readOnly]="true"
        />
      </section>

      <section class="q-stack">
        <q-section-title [title]="LocaleKeys.parentChecklist.tasksSection | q" />
        @if (tasks().length === 0) {
          <div class="q-card q-empty">
            <span class="q-empty__emoji" aria-hidden="true">📝</span>
            <span>{{ LocaleKeys.parentChecklist.noTasksHint | q }}</span>
          </div>
        }
        <div class="tasks">
          @for (task of tasks(); track task.id) {
            <q-task-row [task]="task" (remove)="removeTask(task)" />
          }
        </div>
      </section>
    </main>
  `,
  styles: [
    `
      header h1 {
        margin-block-end: 2px;
      }
      .tally {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-weight: 900;
      }
      .ok {
        color: var(--q-success);
      }
      .rest {
        color: var(--q-primary);
      }
      .tasks {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
    `,
  ],
})
export default class ChecklistScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly store = inject(ActiveChildStore);
  private readonly repository = inject(ParentRepository);
  private readonly i18n = inject(I18nService);
  protected readonly prayerTimes = inject(PrayerTimesStore);

  protected readonly childList = this.store.children;
  protected readonly activeChildId = this.store.activeId;
  protected readonly activeChildName = computed(() => this.store.activeChild()?.name ?? '');

  protected readonly prayers = signal<readonly PrayerRow[]>([]);
  protected readonly tasks = signal<readonly TaskRow[]>([]);
  protected readonly error = signal<string | null>(null);

  protected readonly done = computed(
    () =>
      this.prayers().filter((prayer) => prayer.done).length +
      this.tasks().filter((task) => task.done).length,
  );
  protected readonly remaining = computed(
    () => this.prayers().length + this.tasks().length - this.done(),
  );

  async ngOnInit(): Promise<void> {
    await this.store.load();
    await Promise.all([this.reload(), this.prayerTimes.load()]);
  }

  async select(id: string): Promise<void> {
    this.store.select(id);
    await this.reload();
  }

  private async reload(): Promise<void> {
    const id = this.activeChildId();
    if (!id) return;
    const result = await this.repository.checklist(id);
    if (result.ok) {
      this.prayers.set(result.data.prayers);
      this.tasks.set(result.data.tasks);
      this.error.set(null);
    } else {
      this.show(result.error.message, LocaleKeys.parentChecklist.tasksLoadError);
    }
  }

  async removeTask(task: TaskRow): Promise<void> {
    if (!confirm(this.i18n.t(LocaleKeys.parentChecklist.deleteTaskTitle))) return;
    const result = await this.repository.removeTask(task.id);
    if (result.ok) this.tasks.update((list) => list.filter((row) => row.id !== task.id));
    else this.show(result.error.message, LocaleKeys.parentTasks.deleteError);
  }

  private show(message: string | null, fallback: LocaleKey): void {
    this.error.set(resolveMessage(message || this.i18n.t(fallback), this.i18n));
  }
}
