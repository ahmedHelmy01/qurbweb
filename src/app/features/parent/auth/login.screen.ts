import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { QAuthHero } from '../../../ui/auth-hero';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QField } from '../../../ui/field';
import { QLanguageSwitch } from '../../../ui/language-switch';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { ToastService } from '../../../core/ui/toast.service';
import {
  containsAtWith,
  minLengthWith,
  normalizeEmail,
  requiredWith,
} from '../../../core/forms/message-validators';
import { AuthStore } from '../../auth/auth.store';

@Component({
  selector: 'q-login-screen',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslatePipe,
    QAuthHero,
    QButton,
    QErrorBox,
    QField,
    QLanguageSwitch,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-center-page">
      <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <header class="top"><q-language-switch /></header>

        <q-auth-hero
          emoji="👨‍👩‍👦"
          [title]="'common.login' | q"
          [subtitle]="'parent_auth.login_subtitle' | q"
        />

        <q-field
          formControlName="email"
          icon="email"
          type="email"
          autocomplete="email"
          [placeholder]="'common.email' | q"
        />

        <q-field
          formControlName="password"
          icon="lock"
          type="password"
          autocomplete="current-password"
          [placeholder]="'common.password' | q"
          [serverError]="fieldError('password')"
        />

        @if (auth.message(); as message) {
          <q-error-box [text]="message" />
        }

        <q-button class="submit" type="submit" [loading]="auth.busy()">
          {{ 'parent_auth.login_button' | q }}
        </q-button>

        <div class="foot">
          <span class="q-hint">{{ 'parent_auth.no_account_question' | q }}</span>
          <a routerLink="/parent/register">{{ 'parent_auth.create_account_link' | q }}</a>
        </div>

        <div class="foot foot--alt">
          <a routerLink="/parent/join">{{ 'co_parent.title' | q }}</a>
          <span class="dot" aria-hidden="true">•</span>
          <a routerLink="/child/login">{{ 'parent_auth.child_login_title' | q }}</a>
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
      .top {
        display: flex;
        justify-content: flex-end;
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
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 6px;
        margin-block-start: 24px;
        font-size: var(--q-size-sm);
        color: var(--q-text-secondary);
      }
      .foot--alt {
        margin-block-start: 10px;
        gap: 10px;
        font-weight: 700;
      }
      .dot {
        color: var(--q-text-hint);
      }
    `,
  ],
})
export default class LoginScreen {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthStore);
  protected readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly form = this.formBuilder.group({
    email: [
      '',
      [
        requiredWith(LocaleKeys.parentAuth.emailRequired),
        containsAtWith(LocaleKeys.common.invalidEmail),
      ],
    ],
    password: [
      '',
      [
        requiredWith(LocaleKeys.parentAuth.passwordRequired),
        minLengthWith(8, LocaleKeys.parentAuth.passwordMinLength),
      ],
    ],
  });

  protected fieldError(field: 'password'): string | null {
    return this.auth.fieldErrors()[field] ?? null;
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    const session = await this.auth.login(normalizeEmail(email), password);
    if (session) {
      const greeting = session.name?.trim()
        ? `أهلاً بعودتك يا ${session.name.trim()} 👋`
        : 'أهلاً بعودتك 👋';
      this.toast.info(greeting);
      await this.router.navigate(['/parent']);
    }
  }
}
