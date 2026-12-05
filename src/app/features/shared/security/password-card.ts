import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import {
  minLengthRequiredWith,
  mustMatch,
  requiredWith,
} from '../../../core/forms/message-validators';
import { resolveMessage } from '../../../core/network/error-mapper';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QField } from '../../../ui/field';
import { QSettingsRow } from '../../../ui/settings-row';
import { SecurityRepository } from './data/security.repository';

/**
 * `PasswordTile` + `showChangePasswordSheet`: the same two rules the sheet checks
 * before it sends (`new.length < 6`, `new != confirm`) and the same `PUT
 * me/password` body. The sheet has no rule on the current password — the server
 * answers that one — but a field the user left blank would only waste a call, so
 * it carries the app's own unused `err_current_required` string.
 */
@Component({
  selector: 'q-password-card',
  imports: [ReactiveFormsModule, TranslatePipe, QButton, QErrorBox, QField, QSettingsRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card">
      <q-settings-row
        [title]="LocaleKeys.parentSecurity.changePassword | q"
        icon="key"
        [chevron]="true"
        [hasAction]="true"
        (pressed)="toggle()"
      />
    </div>

    @if (revealed()) {
      <form class="q-card sheet" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <q-field
          formControlName="current"
          icon="lock"
          type="password"
          autocomplete="current-password"
          [placeholder]="LocaleKeys.parentSecurity.currentPassword | q"
        />
        <q-field
          formControlName="next"
          icon="lock"
          type="password"
          autocomplete="new-password"
          [placeholder]="LocaleKeys.parentSecurity.newPassword | q"
        />
        <q-field
          formControlName="confirm"
          icon="lock"
          type="password"
          autocomplete="new-password"
          [placeholder]="LocaleKeys.parentSecurity.confirmNewPassword | q"
        />

        @if (failure(); as message) {
          <q-error-box [text]="message" />
        }
        @if (done(); as message) {
          <p class="q-banner q-banner--success" role="status">{{ message }}</p>
        }

        <q-button type="submit" variant="gradient" [loading]="busy()">
          {{ LocaleKeys.parentSecurity.submit | q }}
        </q-button>
      </form>
    }
  `,
  styles: [
    `
      .sheet {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
        padding: var(--q-space-4);
      }
    `,
  ],
})
export class QPasswordCard {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly repository = inject(SecurityRepository);
  private readonly i18n = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly revealed = signal(false);
  protected readonly busy = signal(false);
  protected readonly done = signal<string | null>(null);
  protected readonly failure = signal<string | null>(null);

  protected readonly next = this.formBuilder.control('', [
    minLengthRequiredWith(6, LocaleKeys.parentSecurity.errNewTooShort),
  ]);

  protected readonly form = this.formBuilder.group({
    current: ['', requiredWith(LocaleKeys.parentSecurity.errCurrentRequired)],
    next: this.next,
    confirm: [
      '',
      [
        requiredWith(LocaleKeys.parentSecurity.errMismatch),
        mustMatch(() => this.next.value, LocaleKeys.parentSecurity.errMismatch),
      ],
    ],
  });

  constructor() {
    // Editing the new password has to re-judge the confirmation, which Angular
    // only re-validates when its own control changes.
    this.next.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.form.controls.confirm.value !== '') {
        this.form.controls.confirm.updateValueAndValidity();
      }
    });
  }

  protected toggle(): void {
    this.done.set(null);
    this.failure.set(null);
    this.revealed.update((open) => !open);
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.failure.set(null);
    const { current, next } = this.form.getRawValue();
    const result = await this.repository.changePassword(current, next);
    this.busy.set(false);
    if (!result.ok) {
      this.done.set(null);
      this.failure.set(resolveMessage(result.error.message, this.i18n));
      return;
    }
    this.form.reset({ current: '', next: '', confirm: '' });
    this.form.markAsPristine();
    this.form.markAsUntouched();
    this.done.set(this.i18n.t(LocaleKeys.parentSecurity.successChanged));
    this.revealed.set(false);
  }
}
