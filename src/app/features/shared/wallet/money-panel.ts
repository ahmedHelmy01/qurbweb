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
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { resolveMessage } from '../../../core/network/error-mapper';
import { QButton } from '../../../ui/button';
import { QField } from '../../../ui/field';

/** What the panel hands back: the same `(amount, note)` pair `SpendDialog` pops. */
export interface MoneyEntry {
  readonly amount: number;
  readonly note: string;
}

/**
 * `SpendDialog` as an inline panel: amount plus an optional note, and the only
 * check the dialog has — a number greater than zero. Both flavors use it (the
 * child logs its own spending, the parent spends from a child's wallet), so the
 * wording comes in from the caller instead of a second copy of this form.
 */
@Component({
  selector: 'q-money-panel',
  imports: [FormsModule, QButton, QField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!open()) {
      <q-button variant="outline" (pressed)="toggle()">{{ trigger() }}</q-button>
    } @else {
      <form class="q-card sheet" (ngSubmit)="submit()">
        <h4>{{ heading() }}</h4>

        <q-field
          type="text"
          [placeholder]="LocaleKeys.parentWallet.amountHint | q"
          [(ngModel)]="amount"
          name="amount"
        />
        <q-field
          [placeholder]="LocaleKeys.parentWallet.noteOptional | q"
          [(ngModel)]="note"
          name="note"
        />

        @if (message(); as text) {
          <p class="q-banner q-banner--error" role="alert">{{ text }}</p>
        }

        <div class="actions">
          <q-button variant="ghost" (pressed)="toggle()">
            {{ LocaleKeys.common.cancel | q }}
          </q-button>
          <q-button variant="gradient" type="submit" [loading]="busy()">
            {{ confirm() | q }}
          </q-button>
        </div>
      </form>
    }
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
        font-size: var(--q-size-lg);
        font-weight: 900;
        color: var(--q-text);
      }
      .actions {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: var(--q-space-2);
      }
    `,
  ],
})
export class QMoneyPanel {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly i18n = inject(I18nService);

  /** The sheet title, already resolved — the caller owns `{name}` interpolation. */
  readonly heading = input.required<string>();
  /** The closed-state button text, e.g. «سجل مصروف». */
  readonly trigger = input.required<string>();
  /** `charge_btn` for the parent's top-up sheet, `record_btn` everywhere else. */
  readonly confirm = input<LocaleKey>(LocaleKeys.parentWallet.recordBtn);
  readonly busy = input(false);

  @Output() readonly saved = new EventEmitter<MoneyEntry>();

  protected readonly open = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected amount = '';
  protected note = '';

  protected message(): string | null {
    const text = this.failure();
    return text ? resolveMessage(text, this.i18n) : null;
  }

  protected toggle(): void {
    this.open.update((value) => !value);
    if (this.open()) this.failure.set(null);
  }

  /** `SpendDialog` only pops when the parsed amount is above zero. */
  protected submit(): void {
    const parsed = Number(this.amount.trim());
    if (this.amount.trim() === '' || !Number.isFinite(parsed) || parsed <= 0) {
      this.failure.set(LocaleKeys.parentWallet.invalidAmount);
      return;
    }
    this.failure.set(null);
    this.saved.emit({ amount: parsed, note: this.note.trim() });
  }

  /** The screen calls this once the movement is on the server. */
  clear(): void {
    this.amount = '';
    this.note = '';
    this.failure.set(null);
    this.open.set(false);
  }

  /** A refused POST keeps the sheet open and shows the server's own words. */
  fail(message: string): void {
    this.failure.set(message || LocaleKeys.childApp.errSpendLog);
  }
}
