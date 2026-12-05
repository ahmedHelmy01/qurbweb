import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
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
import { ChipOption, QChipSelect } from '../../../ui/chip-select';
import { QField } from '../../../ui/field';

/** One manual correction: the amount, the direction, and the key that guards it. */
export interface AdjustEntry {
  readonly amount: number;
  readonly direction: 'in' | 'out';
  readonly key: string;
}

const DIRECTIONS: readonly ChipOption[] = [
  { value: 'in', label: LocaleKeys.common.add },
  { value: 'out', label: LocaleKeys.parentWallet.deduct },
];

/**
 * `WalletAdjustCard`: a hand-written add / deduct against the child's wallet.
 * One idempotency key per operation, rotated whenever the amount or the
 * direction changes — so an edited resubmit never replays the old movement.
 */
@Component({
  selector: 'q-wallet-adjust',
  imports: [FormsModule, QButton, QChipSelect, QField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="q-card sheet" (ngSubmit)="submit()">
      <h4>{{ LocaleKeys.parentWallet.manualAdjustTitle | q }}</h4>

      <q-chip-select
        [options]="DIRECTIONS"
        [selected]="direction()"
        (chosen)="setDirection($event)"
      />

      <q-field
        [placeholder]="LocaleKeys.parentWallet.amountHint | q"
        [(ngModel)]="amount"
        (ngModelChange)="rotateKey()"
        name="amount"
      />

      @if (message(); as text) {
        <p class="q-banner q-banner--error" role="alert">{{ text }}</p>
      }

      <q-button variant="gradient" type="submit" [loading]="busy()">
        {{ LocaleKeys.parentWallet.applyAdjust | q }}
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
    `,
  ],
})
export class QWalletAdjustPanel {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly DIRECTIONS = DIRECTIONS;

  private readonly i18n = inject(I18nService);

  readonly busy = input(false);

  @Output() readonly applied = new EventEmitter<AdjustEntry>();

  protected readonly direction = signal<'in' | 'out'>('in');
  protected readonly failure = signal<string | null>(null);

  protected amount = '';

  /** `_opKey`: kept while a failed attempt is retried as-is, rotated on any edit. */
  private operationKey = '';

  protected message(): string | null {
    const text = this.failure();
    return text ? resolveMessage(text, this.i18n) : null;
  }

  protected setDirection(value: string): void {
    this.direction.set(value === 'out' ? 'out' : 'in');
    this.rotateKey();
  }

  protected rotateKey(): void {
    this.operationKey = globalThis.crypto?.randomUUID?.() ?? `web-${Date.now().toString(36)}`;
  }

  protected submit(): void {
    const parsed = Number(this.amount.trim());
    if (this.amount.trim() === '' || !Number.isFinite(parsed) || parsed <= 0) {
      this.failure.set(LocaleKeys.parentWallet.invalidAmount);
      return;
    }
    if (this.operationKey === '') this.rotateKey();
    this.failure.set(null);
    this.applied.emit({ amount: parsed, direction: this.direction(), key: this.operationKey });
  }

  /** The screen calls this once the adjustment landed. */
  clear(): void {
    this.amount = '';
    this.failure.set(null);
    this.rotateKey();
  }

  /** A refused POST keeps the card open, shows the server's words and keeps the key. */
  fail(message: string): void {
    this.failure.set(message || LocaleKeys.parentWallet.adjustWalletError);
  }
}
