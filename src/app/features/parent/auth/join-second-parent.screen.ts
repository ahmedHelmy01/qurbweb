import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { QAuthHero } from '../../../ui/auth-hero';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QField } from '../../../ui/field';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import {
  containsAtWith,
  minLengthRequiredWith,
  minLengthWith,
  mustMatch,
  normalizeEmail,
  requiredWith,
} from '../../../core/forms/message-validators';
import { AuthStore } from '../../auth/auth.store';

/**
 * `POST /auth/co-parent/accept` takes the invite `code` plus the second
 * parent's `name`, `email`, and `password` alongside `device_uid` and `platform`.
 */
@Component({
  selector: 'q-join-second-parent-screen',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, QAuthHero, QButton, QErrorBox, QField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-center-page">
      <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <q-auth-hero
          emoji="🤝"
          backHref="/parent/login"
          [title]="'co_parent.title' | q"
          [subtitle]="'co_parent.subtitle' | q"
        />

        <q-field
          formControlName="code"
          icon="person"
          autocomplete="off"
          [placeholder]="'co_parent.code_hint' | q"
          [serverError]="fieldError('code')"
        />

        <q-field
          formControlName="name"
          icon="person"
          autocomplete="name"
          [placeholder]="'parent_auth.full_name_hint' | q"
          [serverError]="fieldError('name')"
        />

        <q-field
          formControlName="email"
          icon="email"
          type="email"
          autocomplete="email"
          [placeholder]="'common.email' | q"
          [serverError]="fieldError('email')"
        />

        <q-field
          formControlName="password"
          icon="lock"
          type="password"
          autocomplete="new-password"
          [placeholder]="'common.password' | q"
          [serverError]="fieldError('password')"
        />

        <q-field
          formControlName="confirmPassword"
          icon="lock"
          type="password"
          autocomplete="new-password"
          [placeholder]="'parent_auth.confirm_password_hint' | q"
        />

        @if (auth.message(); as message) {
          <q-error-box [text]="message" />
        }

        <q-button class="submit" type="submit" [loading]="auth.busy()">
          {{ 'co_parent.join_button' | q }}
        </q-button>

        <div class="foot">
          <a routerLink="/parent/login">{{ 'parent_auth.sign_in_link' | q }}</a>
        </div>
      </form>
    </main>
  `,
  styles: [
    `
      .form {
        inline-size: min(100%, var(--q-max-form-width));
        display: flex;
        flex-direction: column;
      }
      q-field + q-field {
        margin-block-start: 14px;
      }
      q-error-box {
        margin-block-start: 12px;
      }
      .submit {
        margin-block-start: 22px;
      }
      .foot {
        margin-block-start: 24px;
        text-align: center;
        font-size: var(--q-size-sm);
        font-weight: 700;
      }
    `,
  ],
})
export default class JoinSecondParentScreen {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthStore);
  protected readonly router = inject(Router);

  protected readonly password = this.formBuilder.control('', [
    requiredWith(LocaleKeys.parentAuth.passwordRequired),
    minLengthWith(8, LocaleKeys.parentAuth.passwordMinLength),
  ]);

  protected readonly form = this.formBuilder.group({
    code: ['', requiredWith(LocaleKeys.coParent.codeRequired)],
    name: ['', minLengthRequiredWith(3, LocaleKeys.parentAuth.fullNameRequired)],
    email: [
      '',
      [
        requiredWith(LocaleKeys.parentAuth.emailRequired),
        containsAtWith(LocaleKeys.common.invalidEmail),
      ],
    ],
    password: this.password,
    confirmPassword: [
      '',
      [
        minLengthRequiredWith(1, LocaleKeys.parentAuth.passwordRequired),
        mustMatch(() => this.password.value, LocaleKeys.parentAuth.passwordsMismatch),
      ],
    ],
  });

  protected fieldError(field: 'code' | 'name' | 'email' | 'password'): string | null {
    return this.auth.fieldErrors()[field] ?? null;
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { code, name, email, password } = this.form.getRawValue();
    const session = await this.auth.joinAsSecondParent(
      code.trim().toUpperCase(),
      name.trim(),
      normalizeEmail(email),
      password,
    );
    if (session) await this.router.navigate(['/parent']);
  }
}
