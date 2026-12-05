import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { requiredWith } from '../../../core/forms/message-validators';
import { QButton } from '../../../ui/button';
import { QField } from '../../../ui/field';
import { QSectionTitle } from '../../../ui/section-title';
import { FamilyStore } from './data/family.store';

/**
 * `GET + PUT api/v1/family/timezone`. Flutter declares the path in
 * `parent_endpoints.dart:175` and never opens a control for it, so the web is
 * the first screen that reads and writes the zone the whole family runs on.
 */
@Component({
  selector: 'q-timezone-card',
  imports: [ReactiveFormsModule, TranslatePipe, QButton, QField, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-card sheet">
      <q-section-title
        [title]="LocaleKeys.parentFamily.timezoneSection | q"
        [sub]="LocaleKeys.parentFamily.timezoneHint | q"
      />

      <form class="row" [formGroup]="form" (ngSubmit)="save()">
        <q-field
          formControlName="zone"
          icon="location"
          [placeholder]="LocaleKeys.account.timezone | q"
          (enterPressed)="save()"
        />
        <q-button
          type="submit"
          variant="gradient"
          [block]="false"
          [loading]="store.zoneBusy()"
          [disabled]="form.pristine"
        >
          {{ LocaleKeys.parentFamily.timezoneSave | q }}
        </q-button>
      </form>

      @if (saved(); as message) {
        <p class="q-banner q-banner--success" role="status">{{ message }}</p>
      }
    </section>
  `,
  styles: [
    `
      .sheet {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
        padding: var(--q-space-4);
      }
      .row {
        display: flex;
        align-items: flex-start;
        gap: var(--q-space-3);
      }
      .row q-field {
        flex: 1;
      }
    `,
  ],
})
export class QTimezoneCard implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  protected readonly store = inject(FamilyStore);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly i18n = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly saved = signal<string | null>(null);

  protected readonly form = this.formBuilder.group({
    zone: ['', requiredWith(LocaleKeys.parentFamily.timezoneRequired)],
  });

  constructor() {
    // The read can land after the card painted, and a field the user has not
    // touched yet has to show the server's zone rather than an empty box.
    effect(() => {
      const zone = this.store.timezone();
      if (this.form.controls.zone.pristine && this.form.controls.zone.value !== zone) {
        this.form.controls.zone.patchValue(zone);
      }
    });
  }

  async ngOnInit(): Promise<void> {
    await this.store.load();
    this.form.controls.zone.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.saved.set(null));
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.controls.zone.value.trim();
    this.saved.set(null);
    if (!(await this.store.saveTimezone(value))) return;

    this.form.controls.zone.patchValue(this.store.timezone());
    this.form.markAsPristine();
    this.saved.set(this.i18n.t(LocaleKeys.parentFamily.timezoneSaved));
  }
}
