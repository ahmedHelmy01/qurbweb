import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { resolveMessage } from '../../../core/network/error-mapper';
import { QButton } from '../../../ui/button';
import { QField } from '../../../ui/field';
import { WalletSeed, WalletSettings } from './data/wallet.repository';
import { plain } from '../../shared/wallet/wallet-store.base';

/**
 * `WalletSettingsCard`: the monthly allowance, the low-balance threshold and the
 * allow-negative switch. There is no GET for these — the live wallet payload
 * carries its own settings — so the form is seeded once per child and re-seeded
 * when the parent switches, never over an edit in progress.
 */
@Component({
  selector: 'q-wallet-settings',
  imports: [FormsModule, QButton, QField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="q-card sheet" (ngSubmit)="save()">
      <h4>{{ LocaleKeys.parentWallet.settingsTitle | q }}</h4>

      <label class="field">
        <span>{{ LocaleKeys.parentWallet.monthlyAllowance | q }}</span>
        <q-field
          [placeholder]="LocaleKeys.parentWallet.amountHint | q"
          [(ngModel)]="allowance"
          name="allowance"
        />
      </label>

      <label class="field">
        <span>{{ LocaleKeys.parentWallet.lowBalance | q }}</span>
        <q-field
          [placeholder]="LocaleKeys.parentWallet.amountHint | q"
          [(ngModel)]="threshold"
          name="threshold"
        />
      </label>

      <label class="switch">
        <input
          type="checkbox"
          role="switch"
          [checked]="negative()"
          (change)="setNegative($event)"
        />
        <span>{{ LocaleKeys.parentWallet.allowNegative | q }}</span>
      </label>

      @if (message(); as text) {
        <p
          class="q-banner"
          [class.q-banner--error]="isError()"
          [class.q-banner--success]="!isError()"
          [attr.role]="isError() ? 'alert' : 'status'"
        >
          {{ text }}
        </p>
      }

      <q-button variant="gradient" type="submit" [loading]="busy()">
        {{ LocaleKeys.parentWallet.saveSettings | q }}
      </q-button>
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
      .field {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
      .field span {
        font-size: var(--q-size-sm);
        font-weight: 700;
        color: var(--q-text-secondary);
      }
      .switch {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        font-size: var(--q-size-sm);
        font-weight: 700;
        color: var(--q-text);
      }
      .switch input {
        inline-size: 20px;
        block-size: 20px;
        accent-color: var(--q-primary);
        cursor: pointer;
      }
    `,
  ],
})
export class QWalletSettingsPanel {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly i18n = inject(I18nService);

  /** Which child the settings belong to; changing it re-seeds the form. */
  readonly childId = input('');
  readonly seed = input<WalletSeed | null>(null);
  readonly busy = input(false);

  @Output() readonly saved = new EventEmitter<WalletSettings>();

  protected allowance = '';
  protected threshold = '';
  private readonly negative = signal(false);
  private readonly failure = signal<string | null>(null);
  protected readonly isError = signal(false);

  private seededFor = '';

  constructor() {
    effect(() => {
      const id = this.childId();
      const values = this.seed();
      // Both signals are read before the guard: the payload arrives after the
      // child id, so a run that stopped early would never re-run to seed the form.
      if (id === '' || values === null || this.seededFor === id) return;
      this.seededFor = id;
      this.allowance = values.monthlyAllowance === null ? '' : plain(values.monthlyAllowance);
      this.threshold = values.lowThreshold === null ? '' : plain(values.lowThreshold);
      this.negative.set(values.allowNegative);
    });
  }

  protected setNegative(event: Event): void {
    this.negative.set((event.target as HTMLInputElement).checked);
  }

  protected message(): string | null {
    const text = this.failure();
    return text ? resolveMessage(text, this.i18n) : null;
  }

  /** The card's own check: two numbers, neither of them negative. */
  protected save(): void {
    const allowance = Number(this.allowance.trim());
    const threshold = Number(this.threshold.trim());
    if (
      this.allowance.trim() === '' ||
      this.threshold.trim() === '' ||
      !Number.isFinite(allowance) ||
      allowance < 0 ||
      !Number.isFinite(threshold) ||
      threshold < 0
    ) {
      this.fail(this.i18n.t(LocaleKeys.parentLocation.coordsNumbersOnly));
      return;
    }
    this.saved.emit({
      monthlyAllowance: allowance,
      lowThreshold: threshold,
      allowNegative: this.negative(),
    });
  }

  /** The screen reports the outcome back through these two calls. */
  succeed(message: string): void {
    this.isError.set(false);
    this.failure.set(message);
  }

  fail(message: string): void {
    this.isError.set(true);
    this.failure.set(message || this.i18n.t(LocaleKeys.parentWallet.saveSettingsError));
  }
}
