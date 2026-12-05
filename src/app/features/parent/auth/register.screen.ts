import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { QAuthHero } from '../../../ui/auth-hero';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QField } from '../../../ui/field';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { ToastService } from '../../../core/ui/toast.service';
import {
  containsAtWith,
  minLengthRequiredWith,
  minLengthWith,
  mustMatch,
  normalizeEmail,
  requiredWith,
} from '../../../core/forms/message-validators';
import { AuthStore } from '../../auth/auth.store';

/** Port of `register_screen.dart`: name, email, password, confirm. */
@Component({
  selector: 'q-register-screen',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslatePipe,
    QAuthHero,
    QButton,
    QErrorBox,
    QField,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-center-page">
      <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <q-auth-hero
          emoji="👨‍👩‍👦"
          backHref="/parent/login"
          [title]="'parent_auth.register_title' | q"
          [subtitle]="'parent_auth.register_subtitle' | q"
        />

        <q-field
          formControlName="name"
          icon="person"
          autocomplete="name"
          [placeholder]="'parent_auth.full_name_hint' | q"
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
          {{ 'parent_auth.create_account_button' | q }}
        </q-button>

        <div class="foot">
          <span class="q-hint">{{ 'parent_auth.have_account_question' | q }}</span>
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
      q-field {
        margin-block-start: 14px;
      }
      q-error-box {
        margin-block-start: 12px;
      }
      .submit {
        margin-block-start: 22px;
      }
      .foot {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 6px;
        margin-block-start: 24px;
        font-size: var(--q-size-sm);
        color: var(--q-text-secondary);
      }
    `,
  ],
})
export default class RegisterScreen {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthStore);
  protected readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly password = this.formBuilder.control('', [
    requiredWith(LocaleKeys.parentAuth.passwordRequired),
    minLengthWith(8, LocaleKeys.parentAuth.passwordMinLength),
  ]);

  protected readonly form = this.formBuilder.group({
    name: [
      '',
      minLengthRequiredWith(3, LocaleKeys.parentAuth.fullNameRequired),
    ],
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

  protected fieldError(field: 'email' | 'password'): string | null {
    return this.auth.fieldErrors()[field] ?? null;
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, email, password } = this.form.getRawValue();
    const session = await this.auth.register(name.trim(), normalizeEmail(email), password);
    if (session) {
      const greeting = session.name?.trim()
        ? `أهلاً بك يا ${session.name.trim()} 👋 تم إنشاء حسابك بنجاح!`
        : 'أهلاً بك 👋 تم إنشاء حسابك بنجاح!';
      this.toast.success(greeting);
      await this.router.navigate(['/parent']);
    }
  }
}
