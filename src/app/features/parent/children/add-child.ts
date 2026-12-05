import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  effect,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QChipSelect } from '../../../ui/chip-select';
import { QField } from '../../../ui/field';
import { GENDER_OPTIONS, STAGE_OPTIONS } from './child-labels';
import { NewChild } from './data/children.repository';

/**
 * `add_child_dialog.dart`: a name, a stage and a gender. An empty name never
 * reaches the server. The birth date is the one field Flutter does not ask for
 * although `POST /children` takes it — the tile shows it, so the web collects it.
 * When `initial` is provided, the same sheet edits an existing child via `PATCH`.
 */
@Component({
  selector: 'q-add-child',
  imports: [FormsModule, QButton, QChipSelect, QField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="q-card sheet" (ngSubmit)="submit()">
      <h4>
        {{ (initial() ? LocaleKeys.common.edit : LocaleKeys.parentChildren.addChildTitle) | q }}
      </h4>

      <q-field
        [placeholder]="LocaleKeys.parentChildren.nameHint | q"
        [(ngModel)]="name"
        name="name"
        (enterPressed)="submit()"
      />

      <span class="label">{{ LocaleKeys.parentChildren.stageLabel | q }}</span>
      <q-chip-select
        [options]="stageOptions"
        [selected]="stage()"
        (chosen)="stage.set($event)"
      />

      <span class="label">{{ LocaleKeys.parentChildCard.genderLabel | q }}</span>
      <q-chip-select
        [options]="genderOptions"
        [selected]="gender()"
        (chosen)="gender.set($event)"
      />

      <span class="label">{{ LocaleKeys.parentChildCard.birthDate | q }}</span>
      <input class="date" type="date" [value]="birthDate()" (change)="setBirth($event)" />

      @if (missing()) {
        <p class="q-banner q-banner--error" role="alert">
          {{ LocaleKeys.parentChildren.nameRequired | q }}
        </p>
      }

      <div class="foot">
        <q-button variant="ghost" [block]="false" (pressed)="cancelled.emit()">
          {{ LocaleKeys.common.cancel | q }}
        </q-button>
        <q-button variant="gradient" type="submit" [block]="false" [loading]="busy()">
          {{ (initial() ? LocaleKeys.common.save : LocaleKeys.common.add) | q }}
        </q-button>
      </div>
    </form>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .sheet {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .sheet h4 {
        margin: 0;
        font-size: var(--q-size-md);
        font-weight: 900;
        color: var(--q-text);
      }
      .label {
        font-size: var(--q-size-xs);
        font-weight: 800;
        color: var(--q-text-secondary);
      }
      .date {
        font: inherit;
        font-size: var(--q-size-sm);
        color: var(--q-text);
        background: var(--q-surface);
        border: 1px solid var(--q-border);
        border-radius: var(--q-radius);
        padding: 10px 12px;
      }
      .foot {
        display: flex;
        justify-content: flex-end;
        gap: var(--q-space-2);
      }
    `,
  ],
})
export class QAddChildSheet {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly stageOptions = STAGE_OPTIONS;
  protected readonly genderOptions = GENDER_OPTIONS;

  /** The dialog's own defaults — `String _stage = 'school'`, `String _gender = 'male'`. */
  protected readonly stage = signal('school');
  protected readonly gender = signal('male');
  protected readonly birthDate = signal('');

  readonly busy = input(false);
  readonly initial = input<NewChild | null>(null);

  @Output() readonly saved = new EventEmitter<NewChild>();
  @Output() readonly cancelled = new EventEmitter<void>();

  protected name = '';
  protected readonly missing = signal(false);

  constructor() {
    effect(() => {
      const value = this.initial();
      if (!value) return;
      this.name = value.name;
      this.stage.set(value.stage || 'school');
      this.gender.set(value.gender || 'male');
      this.birthDate.set(value.birthDate ?? '');
      this.missing.set(false);
    });
  }

  protected setBirth(event: Event): void {
    this.birthDate.set((event.target as HTMLInputElement).value);
  }

  protected submit(): void {
    const trimmed = this.name.trim();
    if (trimmed === '') {
      this.missing.set(true);
      return;
    }
    this.saved.emit({
      name: trimmed,
      birthDate: this.birthDate() === '' ? null : this.birthDate(),
      stage: this.stage(),
      gender: this.gender(),
    });
    this.reset();
  }

  private reset(): void {
    this.name = '';
    this.birthDate.set('');
    this.missing.set(false);
  }
}
