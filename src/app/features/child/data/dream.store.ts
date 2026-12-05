import { Injectable, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { failureReason, resolveMessage } from '../../../core/network/error-mapper';
import { ChildRepository } from './child.repository';
import { DreamRepository } from './dream.repository';
import { RewardsRepository } from './rewards.repository';
import { ChildDream } from '../../shared/dream/dream.models';
import { DreamMilestone, journeyMilestones } from '../../shared/dream/journey-milestones';

/**
 * `child_future_screen.dart` refreshes four providers at once because the journey
 * is made of other reads: the dream and the catalogue from the dream endpoints,
 * the day count and the points from `child/achievements`, the study hours from
 * `child/study/logs`. Nothing here counts anything — a read that does not answer
 * leaves its checkpoint unknown instead of drawing a guessed bar.
 */
@Injectable({ providedIn: 'root' })
export class DreamStore {
  private readonly dreams = inject(DreamRepository);
  private readonly badges = inject(RewardsRepository);
  private readonly progress = inject(ChildRepository);
  private readonly i18n = inject(I18nService);

  readonly active = signal<ChildDream | null>(null);
  readonly templates = signal<readonly ChildDream[]>([]);
  readonly milestones = signal<readonly DreamMilestone[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const [picked, shelf, summary, study] = await Promise.all([
      this.dreams.active(),
      this.dreams.templates(),
      this.badges.achievements(),
      this.progress.progress('study'),
    ]);

    if (picked.ok) this.active.set(picked.data);
    if (shelf.ok) this.templates.set(shelf.data);

    const numbers = summary.ok ? summary.data : null;
    this.milestones.set(
      journeyMilestones(this.i18n, {
        activeDays: numbers?.activeDays ?? null,
        // No endpoint reports a rolling 30-day window, so that stop stays unknown.
        activeDaysLast30: null,
        studyHoursThisMonth: study.ok ? (study.data.month ?? 0) / 60 : 0,
        totalPoints: numbers?.points ?? null,
      }),
    );

    this.error.set(failureReason(picked, this.i18n) ?? failureReason(shelf, this.i18n));
    this.loading.set(false);
  }

  /**
   * Picking and changing are the same POST. The toast names the dream the child
   * tapped, then the screen re-reads — whether it stuck is the server's answer.
   */
  async select(dream: ChildDream): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.notice.set(null);
    const result = await this.dreams.select(dream.id);
    if (result.ok) {
      this.notice.set(this.i18n.t(LocaleKeys.childApp.dreamStarted, { title: dream.title }));
      await this.load();
    } else {
      this.error.set(resolveMessage(result.error.message, this.i18n));
    }
    this.busy.set(false);
  }

  async selectCustom(title: string, icon = '🌟'): Promise<void> {
    const trimmed = title.trim();
    if (trimmed === '' || this.busy()) return;
    this.busy.set(true);
    this.notice.set(null);
    const result = await this.dreams.selectCustom(trimmed, icon);
    if (result.ok) {
      this.notice.set(this.i18n.t(LocaleKeys.childApp.dreamStarted, { title: trimmed }));
      await this.load();
    } else {
      this.error.set(resolveMessage(result.error.message, this.i18n));
    }
    this.busy.set(false);
  }
}
