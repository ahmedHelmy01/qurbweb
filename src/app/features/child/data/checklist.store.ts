import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../core/network/error-mapper';
import { ChildChecklist, ChildPrayer, ChildProfile } from './child.models';
import { ChildRepository } from './child.repository';

/** `child_home_static_data.dart` — only the five chips, used when the server sent no rows. */
const STATIC_PRAYERS: readonly [string, string, LocaleKey][] = [
  ['fajr', '🌅', LocaleKeys.prayers.fajr],
  ['dhuhr', '☀️', LocaleKeys.prayers.dhuhr],
  ['asr', '🌤️', LocaleKeys.prayers.asr],
  ['maghrib', '🌇', LocaleKeys.prayers.maghrib],
  ['isha', '🌙', LocaleKeys.prayers.isha],
];

/**
 * `child_home_provider.dart`: today's checklist and the child's own profile, in
 * one place, because the home hero, the prayer chips and the task rows all read
 * the same payload. Server truth only — a logged prayer is re-read, never
 * flipped locally.
 */
@Injectable({ providedIn: 'root' })
export class ChildChecklistStore {
  private readonly repository = inject(ChildRepository);
  private readonly i18n = inject(I18nService);

  readonly checklist = signal<ChildChecklist | null>(null);
  readonly profile = signal<ChildProfile | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly busyPrayer = signal<string | null>(null);
  readonly busyTask = signal<string | null>(null);
  /** The `home_task_done` snackbar line. */
  readonly cheer = signal<string | null>(null);

  private inflight: Promise<void> | null = null;

  /** The chips are the server's rows; a payload without prayers falls back to the five. */
  readonly prayers = computed<readonly ChildPrayer[]>(() => {
    const rows = this.checklist()?.prayers ?? [];
    if (rows.length > 0) return rows;
    return STATIC_PRAYERS.map(([key, emoji, label]) => ({
      key,
      emoji,
      label: this.i18n.t(label),
      done: false,
    }));
  });

  readonly tasks = computed(() => this.checklist()?.tasks ?? []);
  readonly loaded = computed(() => this.checklist() !== null);
  readonly streak = computed(
    () => this.checklist()?.summary?.currentStreak ?? this.profile()?.currentStreak ?? 0,
  );
  readonly tier = computed(() => this.checklist()?.summary?.tier ?? this.profile()?.tier ?? null);

  /** The hero's numbers, preferring the server's own `summary` counters. */
  readonly totals = computed(() => {
    const summary = this.checklist()?.summary ?? null;
    const tasks = this.tasks();
    const donePrayers = this.prayers().filter((prayer) => prayer.done).length;
    const prayersDone = summary?.prayersDone ?? donePrayers;
    const prayersTotal = summary?.prayersTotal ?? this.prayers().length;
    const tasksTotal = summary?.tasksTotal ?? (this.loaded() ? tasks.length : 0);
    const tasksDone = summary?.tasksDone ?? tasks.filter((task) => task.isDone).length;
    const total = prayersTotal + tasksTotal;
    const done = Math.min(Math.max(prayersDone, 0), prayersTotal) + tasksDone;
    return {
      total,
      done,
      progress: summary?.progress ?? (total === 0 ? 0 : Math.min(1, Math.max(0, done / total))),
    };
  });

  /** `hero_subtitle` while there is nothing to do today, else `home_progress`. */
  readonly subtitle = computed(() => {
    const { total, done } = this.totals();
    return total === 0
      ? this.i18n.t(LocaleKeys.childApp.heroSubtitle)
      : this.i18n.t(LocaleKeys.childApp.homeProgress, { done: `${done}`, total: `${total}` });
  });

  load(force = false): Promise<void> {
    if (!force && this.inflight) return this.inflight;
    if (!force && this.checklist() !== null) return Promise.resolve();
    const request = this.fetch(force).finally(() => {
      if (this.inflight === request) this.inflight = null;
    });
    this.inflight = request;
    return request;
  }

  /** Add-only: an already logged prayer ignores the tap, like the Flutter chip. */
  async logPrayer(key: string): Promise<void> {
    if (this.checklist()?.prayers.some((prayer) => prayer.key === key && prayer.done)) return;
    this.busyPrayer.set(key);
    const result = await this.repository.logPrayer(key);
    this.busyPrayer.set(null);
    if (result.ok) await this.fetch(false);
    else this.fail(result.error.message, LocaleKeys.childApp.errPrayerLog);
  }

  async completeTask(id: string): Promise<void> {
    this.busyTask.set(id);
    const result = await this.repository.completeTask(id);
    this.busyTask.set(null);
    if (result.ok) {
      this.cheer.set(this.i18n.t(LocaleKeys.childApp.homeTaskDone));
      await this.fetch(false);
      return;
    }
    this.fail(result.error.message, LocaleKeys.childApp.errTaskComplete);
  }

  /** Refresh: re-reads both calls so a pull always shows server truth. */
  async refresh(): Promise<void> {
    await this.fetch(true);
  }

  private async fetch(refresh: boolean): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const [checklist, profile] = await Promise.all([
      this.repository.checklist(),
      refresh || this.profile() === null ? this.repository.profile() : Promise.resolve(null),
    ]);
    if (checklist.ok) this.checklist.set(checklist.data);
    else this.fail(checklist.error.message, LocaleKeys.childApp.errTasksLoad);
    if (profile?.ok) this.profile.set(profile.data);
    this.loading.set(false);
  }

  /** Server text first, the Flutter fallback string when the server said nothing. */
  private fail(message: string | null, fallback: LocaleKey): void {
    this.error.set(resolveMessage(message || this.i18n.t(fallback), this.i18n));
  }
}
