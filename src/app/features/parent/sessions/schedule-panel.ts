import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { ChipOption, QChipSelect } from '../../../ui/chip-select';
import { QSectionTitle } from '../../../ui/section-title';
import { DayChip, ScheduleDraft } from '../data/sessions.copy';
import { SportSchedule } from '../data/sessions.parsers';
import { QScheduleRow } from './schedule-row';

const K = LocaleKeys.parentSessions;
const CH = LocaleKeys.parentChildren;

/** 17:00 — the hour `add_sport_schedule_sheet.dart` opens on. */
const DEFAULT_TIME = '17:00';

/**
 * `manage_sport_schedule_section.dart` + `add_sport_schedule_sheet.dart`: the
 * parent's recurring sport appointments and the form that creates one. The sport
 * comes from the server catalogue so the real `sport_type_id` is what gets sent,
 * and the day chips carry the API's codes under their Arabic labels.
 */
@Component({
  selector: 'q-schedule-panel',
  imports: [FormsModule, TranslatePipe, QButton, QChipSelect, QScheduleRow, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-section-title
      [title]="CH.sportScheduleTitle | q"
      [action]="CH.addAppointmentAction | q"
      (actionPressed)="open.set(!open())"
    />

    @if (error()) {
      <p class="q-banner q-banner--error" role="alert">{{ error() }}</p>
    }

    @if (loading()) {
      <div class="q-skeleton" aria-hidden="true"></div>
    } @else if (rows().length === 0) {
      <p class="q-hint">{{ CH.noSchedulesHint | q }}</p>
    } @else {
      <div class="list">
        @for (row of rows(); track row.id) {
          <q-schedule-row [row]="row" (removed)="removed.emit(row.id)" />
        }
      </div>
    }

    @if (open()) {
      <form class="q-card sheet" (ngSubmit)="submit()">
        <span class="label">{{ K.sportLabel | q }}</span>
        <q-chip-select [options]="sportChips()" [selected]="sport()" (chosen)="sport.set($event)" />

        <span class="label">{{ K.timeLabel | q }}</span>
        <input class="time" type="time" [value]="time()" (change)="setTime($event)" />

        <span class="label">{{ K.daysLabel | q }}</span>
        <q-chip-select [options]="dayChips()" [selected]="codes()" (chosen)="toggle($event)" />

        @if (refusal()) {
          <p class="q-banner q-banner--error" role="alert">{{ refusal() }}</p>
        }

        <div class="foot">
          <q-button variant="ghost" [block]="false" (pressed)="cancel()">{{
            LocaleKeys.common.cancel | q
          }}</q-button>
          <q-button variant="gradient" type="submit" [block]="false" [loading]="busy()">{{
            K.addScheduleBtn | q
          }}</q-button>
        </div>
      </form>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .q-skeleton {
        block-size: 72px;
      }
      .list {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
      .sheet {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .label {
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
      }
      .time {
        font: inherit;
        font-size: var(--q-size-sm);
        color: var(--q-text);
        background: var(--q-surface);
        border: 1px solid var(--q-border);
        border-radius: var(--q-radius);
        padding: 10px 12px;
        inline-size: fit-content;
      }
      .foot {
        display: flex;
        justify-content: flex-end;
        gap: var(--q-space-2);
      }
    `,
  ],
})
export class QSchedulesPanel {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly K = K;
  protected readonly CH = CH;
  private readonly i18n = inject(I18nService);

  readonly rows = input.required<readonly SportSchedule[]>();
  readonly sports = input.required<readonly DayChip[]>();
  readonly days = input.required<readonly DayChip[]>();
  readonly loading = input(false);
  readonly busy = input(false);
  readonly error = input<string | null>(null);

  @Output() readonly added = new EventEmitter<ScheduleDraft>();
  @Output() readonly removed = new EventEmitter<string>();

  protected readonly open = signal(false);
  protected readonly sport = signal('');
  protected readonly time = signal(DEFAULT_TIME);
  /** The day codes switched on — the `repeat_days` array the API is sent. */
  protected readonly codes = signal<readonly string[]>([]);
  protected readonly refusal = signal<string | null>(null);

  protected readonly sportChips = computed<ChipOption[]>(() =>
    this.sports().map((option) => ({ value: option.code, text: option.label })),
  );

  protected readonly dayChips = computed<ChipOption[]>(() =>
    this.days().map((option) => ({ value: option.code, text: option.label })),
  );

  /** `FilterChip` switches one day at a time, so a second tap removes it again. */
  protected toggle(code: string): void {
    this.refusal.set(null);
    const current = this.codes();
    this.codes.set(
      current.includes(code) ? current.filter((day) => day !== code) : [...current, code],
    );
  }

  protected setTime(event: Event): void {
    this.time.set((event.target as HTMLInputElement).value);
  }

  protected submit(): void {
    if (this.sport() === '') {
      this.refusal.set(this.i18n.t(K.selectSportError));
      return;
    }
    if (this.codes().length === 0) {
      this.refusal.set(this.i18n.t(K.selectDayError));
      return;
    }
    this.refusal.set(null);
    this.added.emit({ sport: this.sport(), days: this.codes(), time: this.time() });
    this.cancel();
  }

  protected cancel(): void {
    this.open.set(false);
    this.sport.set('');
    this.codes.set([]);
  }
}
