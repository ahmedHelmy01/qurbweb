import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../core/i18n/locale-keys';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { QuranSurahsStore } from '../features/child/data/quran-surahs.store';
import { QButton } from './button';
import { ChipOption, QChipSelect } from './chip-select';
import { QField } from './field';
import { LedgerPort } from './ledger';

/**
 * `study_log_form.dart` / `sport_log_form.dart` / the hifz screen in one panel —
 * used by the child's three progress screens. The order is the Flutter order:
 * subject or surah first, then the amount chips, then save — and a missing
 * choice is refused with the app's own string instead of a silent no-op.
 * Nothing is stored locally: after a save the port re-reads the ledger, so the
 * numbers on screen stay the server's.
 */
@Component({
  selector: 'q-ledger-log',
  imports: [FormsModule, QButton, QChipSelect, QField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="q-card sheet" (ngSubmit)="submit()">
      @if (pickerLabel()) {
        <div class="field">
          <span class="label">{{ pickerLabel() }}</span>
          <q-chip-select
            [options]="optionChips()"
            [selected]="picked()"
            (chosen)="choose($event)"
          />
          @if (adding()) {
            <div class="pair">
              <q-field
                [placeholder]="nameHint()"
                [(ngModel)]="draft"
                name="draft"
                (enterPressed)="addOption()"
              />
              <q-button variant="outline" (pressed)="addOption()">{{
                LocaleKeys.common.add | q
              }}</q-button>
            </div>
          } @else if (addLabel()) {
            <button type="button" class="link" (click)="adding.set(true)">{{ addLabel() }}</button>
          }
        </div>
      } @else {
        <q-field
          [placeholder]="nameHint()"
          [listId]="surahs().length > 0 ? 'q-quran-surahs' : null"
          [(ngModel)]="surah"
          name="surah"
        />
        @if (surahs().length > 0) {
          <datalist id="q-quran-surahs">
            @for (item of surahs(); track item.number) {
              <option [value]="item.name">{{ item.number }} · {{ item.name }} ({{ item.ayahCount }})</option>
            }
          </datalist>
        }
      }

      <div class="field">
        <span class="label">{{ questionLabel() }}</span>
        <q-chip-select
          [options]="amountChips()"
          [selected]="currentAmount()"
          (chosen)="setAmount($event)"
        />
      </div>

      @if (invalid()) {
        <p class="q-banner q-banner--error" role="alert">{{ invalid() }}</p>
      }
      @if (port().error()) {
        <p class="q-banner q-banner--error" role="alert">{{ port().error() }}</p>
      }
      @if (port().notice(); as note) {
        <p class="q-banner q-banner--success">{{ note }}</p>
      }

      <q-button variant="gradient" type="submit" [loading]="port().busy()">{{
        submitLabel()
      }}</q-button>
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
      .field {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
      .label {
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
      }
      .pair {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: end;
        gap: var(--q-space-2);
      }
      .link {
        align-self: flex-start;
        border: none;
        background: none;
        padding: 0;
        font: inherit;
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-primary);
        cursor: pointer;
      }
    `,
  ],
})
export class QLedgerLog implements OnInit {
  readonly port = input.required<LedgerPort>();
  protected readonly LocaleKeys = LocaleKeys;
  private readonly i18n = inject(I18nService);
  private readonly surahsStore = inject(QuranSurahsStore);

  protected readonly surahs = this.surahsStore.surahs;

  ngOnInit(): void {
    if (this.isHifz()) void this.surahsStore.load();
  }

  protected surah = '';
  protected draft = '';

  /** Empty until the parent picks a chip; unset means the ledger's own default. */
  protected readonly amount = signal('');
  protected readonly picked = signal('');
  protected readonly adding = signal(false);
  protected readonly invalid = signal<string | null>(null);

  private readonly copy = computed(() => this.port().copy());

  /** What the Dart screens pre-select: 1 page, 1 hour, 30 minutes. */
  protected readonly currentAmount = computed(() => this.amount() || this.port().defaultAmount());

  protected readonly pickerLabel = computed(() => this.key(this.copy().picker));
  protected readonly addLabel = computed(() => this.key(this.copy().addTitle));
  protected readonly nameHint = computed(() =>
    this.i18n.t(this.copy().nameHint ?? LocaleKeys.childApp.hifzSurahHint),
  );
  protected readonly questionLabel = computed(() => this.i18n.t(this.copy().question));
  protected readonly submitLabel = computed(() =>
    this.i18n.t(this.port().busy() ? LocaleKeys.childApp.saving : this.copy().saveBtn),
  );

  protected readonly amountChips = computed<ChipOption[]>(() =>
    this.port()
      .amounts()
      .map((entry) => ({ value: `${entry.value}`, text: entry.label })),
  );

  protected readonly optionChips = computed<ChipOption[]>(() =>
    this.port()
      .options()
      .map((option) => ({
        // The catalog id, not the name: the live log endpoints validate
        // `subject_id` / `sport_type_id` and answer 422 without it.
        value: option.id ? option.id : option.name,
        text: option.emoji ? `${option.emoji} ${option.name}` : option.name,
      })),
  );

  protected choose(value: string): void {
    this.picked.set(value);
    this.invalid.set(null);
  }

  protected setAmount(value: string): void {
    this.amount.set(value);
    this.invalid.set(null);
  }

  /** The Dart screens refuse an empty name and toast their own reason. */
  protected async submit(): Promise<void> {
    const label = this.isHifz() ? this.surah.trim() : this.picked().trim();
    if (label === '') {
      this.invalid.set(this.port().rejectMessage());
      return;
    }
    this.invalid.set(null);
    const option = this.port()
      .options()
      .find((row) => (row.id ? row.id : row.name) === label);
    const name = option?.name ?? label;
    if (await this.port().log(Number(this.currentAmount()), name, option?.id ?? '')) this.clear();
  }

  protected async addOption(): Promise<void> {
    const label = this.draft.trim();
    if (label === '' || !(await this.port().addOption(label))) return;
    this.draft = '';
    this.adding.set(false);
    // The reload carries the server id, so the new row is picked by that id.
    const created = this.port().options().find((row) => row.name === label);
    this.picked.set(created?.id || label);
  }

  /** Same reset `child_hifz_screen.dart` does once the log is accepted. */
  private clear(): void {
    this.surah = '';
    this.picked.set('');
    this.amount.set('');
  }

  /** Hifz is the one ledger with no server-side option list. */
  private isHifz(): boolean {
    return this.copy().picker === null;
  }

  private key(value: LocaleKey | null): string {
    return value === null ? '' : this.i18n.t(value);
  }
}
