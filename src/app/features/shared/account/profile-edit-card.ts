import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  EventEmitter,
  Output,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import {
  containsAtWith,
  minLengthRequiredWith,
  normalizeEmail,
} from '../../../core/forms/message-validators';
import { firstFieldMessages, resolveMessage } from '../../../core/network/error-mapper';
import { QurbIdentity } from '../../../core/session/qurb-session';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QField } from '../../../ui/field';
import { QSectionTitle } from '../../../ui/section-title';
import { AccountRepository } from './data/account.repository';

/**
 * `PUT api/v1/me`: the same three fields `ProfileForm` edits in
 * `profile_form.dart`, sent as the trimmed `{name, phone, email}` body
 * `shared_remote.dart:81` builds. `OPTIONS child/profile` answers
 * `Allow: GET,HEAD`, so the child never gets this card — only the parent shell
 * mounts it.
 */
@Component({
  selector: 'q-profile-edit-card',
  imports: [ReactiveFormsModule, TranslatePipe, QButton, QErrorBox, QField, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-card sheet">
      <q-section-title
        [title]="LocaleKeys.parentProfile.title | q"
        [sub]="LocaleKeys.parentProfile.myAccount | q"
      />

      <form class="fields" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <q-field
          formControlName="name"
          icon="person"
          autocomplete="name"
          [serverError]="fieldError('name')"
          [placeholder]="LocaleKeys.parentProfile.fullName | q"
          (enterPressed)="save()"
        />
        <q-field
          formControlName="phone"
          icon="phone"
          type="tel"
          autocomplete="tel"
          [placeholder]="LocaleKeys.parentProfile.phone | q"
          (enterPressed)="save()"
        />
        <q-field
          formControlName="email"
          icon="email"
          type="email"
          autocomplete="email"
          [serverError]="fieldError('email')"
          [placeholder]="LocaleKeys.parentProfile.email | q"
          (enterPressed)="save()"
        />

        @if (failure(); as message) {
          <q-error-box [text]="message" />
        }
        @if (done(); as message) {
          <p class="q-banner q-banner--success" role="status">{{ message }}</p>
        }

        <q-button
          type="submit"
          variant="gradient"
          [loading]="busy()"
          [disabled]="form.pristine || busy()"
        >
          {{ LocaleKeys.parentProfile.saveChanges | q }}
        </q-button>
      </form>
    </section>
  `,
  styles: [
    `
      .sheet {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-4);
        padding: var(--q-space-4);
      }
      .fields {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
    `,
  ],
})
export class QProfileEditCard {
  protected readonly LocaleKeys = LocaleKeys;

  readonly identity = input<QurbIdentity>({});

  @Output() readonly saved = new EventEmitter<QurbIdentity>();

  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly accounts = inject(AccountRepository);
  private readonly i18n = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly busy = signal(false);
  protected readonly done = signal<string | null>(null);
  protected readonly failure = signal<string | null>(null);
  private readonly serverFields = signal<Record<string, string>>({});

  protected readonly form = this.formBuilder.group({
    name: ['', minLengthRequiredWith(3, LocaleKeys.parentAuth.fullNameRequired)],
    phone: [''],
    email: ['', containsAtWith(LocaleKeys.common.invalidEmail)],
  });

  constructor() {
    // The read can land after the card painted, and a field nobody has typed in
    // still has to show what the server sent rather than an empty box.
    effect(() => {
      const person = this.identity();
      if (this.form.pristine) {
        this.form.patchValue(
          { name: person.name ?? '', phone: person.phone ?? '', email: person.email ?? '' },
          { emitEvent: false },
        );
      }
    });

    // Anything the user types makes an older answer — good or bad — stale.
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.done.set(null);
      this.failure.set(null);
      this.serverFields.set({});
    });
  }

  protected fieldError(field: 'name' | 'email'): string | null {
    return this.serverFields()[field] ?? null;
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.failure.set(null);
    const values = this.form.getRawValue();
    const result = await this.accounts.updateProfile({
      name: values.name.trim(),
      phone: values.phone.trim(),
      email: normalizeEmail(values.email),
    });
    this.busy.set(false);

    if (!result.ok) {
      this.done.set(null);
      this.serverFields.set(firstFieldMessages(result.error.fieldErrors));
      this.failure.set(resolveMessage(result.error.message, this.i18n));
      return;
    }
    this.form.markAsPristine();
    this.done.set(this.i18n.t(LocaleKeys.parentProfile.savedOk));
    this.saved.emit(result.data);
  }
}
