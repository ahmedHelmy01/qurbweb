import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  EventEmitter,
  Output,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { I18nService } from '../core/i18n/i18n.service';
import { resolveMessage } from '../core/network/error-mapper';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { sanitizeText } from '../core/security/sanitizer';
import { QIcon } from './icon';

/**
 * The web twin of `AuthField` / `AppTextField`: leading icon, filled surface,
 * 16px radius, password eye toggle and the error line under the field.
 * Validators return the message text (like the Dart validators), so the first
 * error value is already what the user should read.
 */
@Component({
  selector: 'q-field',
  imports: [QIcon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-field" [class.q-field--invalid]="!!errorText()">
      <div class="q-field__control">
        @if (icon()) {
          <span class="q-field__icon"><q-icon [name]="icon()!" [size]="20" /></span>
        }
        <input
          class="q-field__input"
          [type]="inputType()"
          [placeholder]="placeholder()"
          [attr.aria-label]="placeholder()"
          [attr.autocomplete]="autocomplete()"
          [attr.list]="listId()"
          [value]="model()"
          [disabled]="isDisabled()"
          (input)="onInput($event)"
          (blur)="markTouched()"
          (keydown.enter)="enterPressed.emit()"
        />
        @if (isSecret()) {
          <button
            type="button"
            class="q-field__suffix"
            [attr.aria-label]="(revealed() ? 'common.hide_password' : 'common.show_password') | q"
            (click)="revealed.set(!revealed())"
          >
            <q-icon [name]="revealed() ? 'visibility-off' : 'visibility'" [size]="20" />
          </button>
        }
      </div>
      @if (errorText()) {
        <span class="q-field__error">{{ errorText() }}</span>
      }
    </div>
  `,
})
export class QField implements ControlValueAccessor, AfterViewInit {
  readonly icon = input<string>();
  readonly type = input<'text' | 'email' | 'password' | 'tel'>('text');
  readonly placeholder = input('');
  readonly autocomplete = input('off');
  readonly listId = input<string | null>(null);
  /** Server-side error for this control — wins over the validator message. */
  readonly serverError = input<string | null>(null);

  @Output() readonly enterPressed = new EventEmitter<void>();

  protected readonly revealed = signal(false);
  protected readonly model = signal('');
  protected readonly isDisabled = signal(false);

  private propagateChange: (value: string) => void = () => {};
  private notifyTouched: () => void = () => {};

  /**
   * Bumped by every `AbstractControl` event so `errorText` recomputes. The
   * control itself is not a signal, and this build is zoneless, so without it
   * a validator error would only appear once something else re-rendered.
   */
  private readonly controlTick = signal(0);

  /**
   * Registered by hand rather than through an `NG_VALUE_ACCESSOR` provider: the
   * provider plus `inject(NgControl)` on the same element is a cycle (NG0200).
   */
  private readonly ngControl = inject(NgControl, { optional: true, self: true });

  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(I18nService);

  constructor() {
    if (this.ngControl) this.ngControl.valueAccessor = this;
  }

  ngAfterViewInit(): void {
    this.ngControl?.control?.events
      ?.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.controlTick.update((tick) => tick + 1));
  }

  protected isSecret = computed(() => this.type() === 'password');

  protected inputType = computed(() =>
    this.isSecret() ? (this.revealed() ? 'text' : 'password') : this.type(),
  );

  protected errorText = computed<string | null>(() => {
    this.controlTick();
    if (this.serverError()) return resolveMessage(this.serverError()!, this.i18n);
    const control = this.ngControl?.control;
    if (!control || !control.touched || control.valid) return null;
    const first = Object.values(control.errors ?? {})[0];
    // Validators carry `group.key` strings exactly like the Dart validators do,
    // so the field translates them and the label follows the active language.
    return typeof first === 'string' ? resolveMessage(first, this.i18n) : null;
  });

  onInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    // Same contract as `SecurityTextInputFormatter` on mobile: strip shell tags
    // and event handlers while typing, then put the clean value back so the
    // control, the model and the screen never disagree.
    const clean = sanitizeText(target.value);
    if (clean !== target.value) target.value = clean;
    this.model.set(clean);
    this.propagateChange(clean);
  }

  markTouched(): void {
    this.notifyTouched();
  }

  writeValue(value: unknown): void {
    this.model.set(value == null ? '' : String(value));
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.propagateChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.notifyTouched = fn;
  }
}
