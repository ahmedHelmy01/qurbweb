import { Injectable, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import type { ApiException } from '../../../core/network/api-exception';
import { resolveMessage } from '../../../core/network/error-mapper';
import { ProgressOption } from '../../child/data/child.models';
import { ActiveChildStore } from './active-child.store';
import { DAY_CODES, DAY_LABELS, DayChip, ScheduleDraft } from './sessions.copy';
import { SportSchedule, numeric, optionIdFor } from './sessions.parsers';
import { SessionsRepository } from './sessions.repository';

const P = LocaleKeys.parentSessions;

/**
 * `sport_schedule` CRUD — the recurring appointments the parent sets from
 * `manage_sport_schedule_section.dart`. The sheet picks from the server's sport
 * catalogue because the API wants the `sport_type_id`, not a typed name, and the
 * chips send the API's day codes rather than the Arabic labels on screen.
 */
@Injectable({ providedIn: 'root' })
export class SportScheduleStore {
  private readonly repo = inject(SessionsRepository);
  private readonly i18n = inject(I18nService);
  private readonly active = inject(ActiveChildStore);

  readonly schedules = signal<readonly SportSchedule[]>([]);
  readonly sports = signal<ProgressOption[]>([]);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  /**
   * The day codes this client sends read back as the same Arabic words the chips
   * show; any other wording the server answers with is kept as it was written.
   */
  private readonly dayWords = (token: string): string => {
    const index = (DAY_CODES as readonly string[]).indexOf(token);
    return index < 0 ? token : this.i18n.t(DAY_LABELS[index]);
  };

  /** The seven chips, each carrying the vocabulary the API answers to. */
  days(): readonly DayChip[] {
    return DAY_CODES.map((code, index) => ({ code, label: this.i18n.t(DAY_LABELS[index]) }));
  }

  /** The sport chips the sheet picks from — the same catalogue the log sheet uses. */
  sportChips(): readonly DayChip[] {
    return this.sports().map((sport) => ({
      code: sport.name,
      label: sport.emoji ? `${sport.emoji} ${sport.name}` : sport.name,
    }));
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const [rows, catalog] = await Promise.all([
      this.repo.schedules(this.dayWords),
      this.repo.sportTypes(),
    ]);
    if (rows.ok) this.schedules.set(rows.data);
    else this.error.set(resolveMessage(rows.error.message, this.i18n));
    if (catalog.ok) this.sports.set(catalog.data);
    this.loading.set(false);
  }

  /**
   * Save the sheet's draft. The refusals are the panel's own, checked in the
   * Flutter order — sport, child, then day — and land in `error()` so the screen
   * shows one banner whether the form or the server said no.
   */
  async add(draft: ScheduleDraft): Promise<void> {
    const sportTypeId = optionIdFor(this.sports(), draft.sport);
    if (sportTypeId === null) {
      this.error.set(this.i18n.t(P.selectSportError));
      return;
    }
    const childId = this.active.activeId();
    if (!childId) {
      this.error.set(this.i18n.t(P.selectChildError));
      return;
    }
    if (draft.days.length === 0) {
      this.error.set(this.i18n.t(P.selectDayError));
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    const result = await this.repo.addSchedule(
      {
        sport_type_id: numeric(sportTypeId),
        repeat_days: draft.days,
        start_time: draft.time,
        child_id: childId,
      },
      this.dayWords,
    );
    if (result.ok) await this.load();
    else this.error.set(this.daysRejected(result.error));
    this.busy.set(false);
  }

  async remove(id: string): Promise<void> {
    this.error.set(null);
    const result = await this.repo.removeSchedule(id);
    if (result.ok) await this.load();
    else this.error.set(resolveMessage(result.error.message, this.i18n));
  }

  /**
   * Laravel answers an unknown day with `repeat_days.0: …`; this build cannot
   * know the accepted vocabulary, so it says that plainly instead of surfacing a
   * field path the parent can do nothing with. `docs/backend-gaps.md` asks.
   */
  private daysRejected(error: ApiException): string {
    const namesTheField =
      Object.keys(error.fieldErrors ?? {}).some((key) => key.startsWith('repeat_days')) ||
      error.message.includes('repeat_days');
    return namesTheField
      ? this.i18n.t(P.repeatDaysRejected)
      : resolveMessage(error.message, this.i18n);
  }
}
