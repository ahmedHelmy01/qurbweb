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
import { requiredWith } from '../../../core/forms/message-validators';
import { AuthStore } from '../../auth/auth.store';

/**
 * Port of `child_login_screen.dart`. The device id is minted inside
 * `AuthRepository.linkChildDevice` and then sent as `X-Device-Uid` on every
 * later child call, exactly like the Flutter binding.
 */
@Component({
  selector: 'q-child-login-screen',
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
          emoji="🧒"
          [title]="'parent_auth.child_login_title' | q"
          [subtitle]="'parent_auth.child_login_subtitle' | q"
        />

        <q-field
          formControlName="code"
          icon="check-circle"
          autocomplete="off"
          [placeholder]="'parent_auth.child_invite_hint' | q"
          [serverError]="fieldError('code')"
        />

        @if (auth.message(); as message) {
          <q-error-box [text]="message" />
        }

        <q-button class="submit" type="submit" [loading]="auth.busy()">
          {{ 'parent_auth.link_device_button' | q }}
        </q-button>

        <div class="foot">
          <a routerLink="/parent/login">{{ 'common.login' | q }}</a>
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
export default class ChildLoginScreen {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthStore);
  protected readonly router = inject(Router);

  protected readonly form = this.formBuilder.group({
    code: ['', requiredWith(LocaleKeys.parentAuth.childInviteRequired)],
  });

  protected fieldError(field: 'code'): string | null {
    return this.auth.fieldErrors()[field] ?? null;
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const code = this.form.getRawValue().code.trim().toUpperCase();
    const session = await this.auth.linkChildDevice(code);
    if (session) await this.router.navigate(['/child']);
  }
}
