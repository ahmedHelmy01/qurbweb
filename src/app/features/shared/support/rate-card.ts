import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QIcon } from '../../../ui/icon';
import { QField } from '../../../ui/field';
import { QSettingsRow } from '../../../ui/settings-row';
import { SupportStore } from './data/support.store';

/**
 * `rate_app_dialog.dart`, but as a row inside the settings group instead of a
 * modal: five stars, an optional comment and a submit that stays dead until a
 * star is picked — the same `onPressed: stars == 0 ? null : …` rule. The
 * dialog's Play Store hand-off has no web twin, so the card only records the
 * rating and says thanks.
 */
@Component({
  selector: 'q-rate-card',
  imports: [FormsModule, TranslatePipe, QButton, QErrorBox, QField, QIcon, QSettingsRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-settings-row
      [title]="LocaleKeys.parentSettings.rateApp | q"
      [sub]="LocaleKeys.parentSettingsExtra.rateHintSelect | q"
      icon="star"
      accent="#D9A441"
      [chevron]="true"
      [hasAction]="true"
      (pressed)="open.update((shown) => !shown)"
    />

    @if (open()) {
      <section class="sheet">
        <h4>{{ LocaleKeys.parentSettingsExtra.rateQuestion | q }}</h4>

        <div
          class="stars"
          role="radiogroup"
          [attr.aria-label]="LocaleKeys.parentSettings.rateApp | q"
        >
          @for (star of stars; track star) {
            <button
              type="button"
              class="star"
              role="radio"
              [attr.aria-checked]="store.stars() === star"
              [class.star--lit]="star <= store.stars()"
              [disabled]="store.busy()"
              (click)="store.stars.set(star)"
            >
              <q-icon name="star" [size]="26" />
              <span class="sr">{{ star }}</span>
            </button>
          }
        </div>

        <p class="q-hint">{{ hint() }}</p>

        <q-field
          [placeholder]="LocaleKeys.parentSettingsExtra.rateCommentHint | q"
          [(ngModel)]="comment"
          name="comment"
        />

        @if (store.error(); as message) {
          <q-error-box [text]="message" />
        }

        <div class="actions">
          <q-button variant="ghost" [disabled]="store.busy()" (pressed)="dismiss()">
            {{ LocaleKeys.parentSettingsExtra.rateLater | q }}
          </q-button>
          <q-button
            variant="gradient"
            [loading]="store.busy()"
            [disabled]="store.stars() === 0"
            (pressed)="submit()"
          >
            {{ LocaleKeys.parentSettingsExtra.rateSubmit | q }}
          </q-button>
        </div>
      </section>
    }

    @if (!open() && store.notice(); as message) {
      <p class="q-banner q-banner--success" role="status">{{ message }}</p>
    }
  `,
  styles: [
    `
      :host > .q-banner {
        margin-block: var(--q-space-2);
      }
      .sheet {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
        margin: var(--q-space-2) 0 var(--q-space-3);
        padding: var(--q-space-4);
        border-radius: var(--q-radius);
        border: 1.5px solid color-mix(in srgb, var(--q-border) 80%, transparent);
        background: color-mix(in srgb, var(--q-primary) 4%, var(--q-surface));
      }
      .sheet h4 {
        margin: 0;
        font-size: var(--q-size-md);
        font-weight: 900;
        color: var(--q-text);
      }
      .stars {
        display: flex;
        gap: var(--q-space-2);
      }
      .star {
        display: grid;
        place-items: center;
        border: none;
        background: transparent;
        color: color-mix(in srgb, var(--q-border) 80%, transparent);
        cursor: pointer;
        padding: 2px;
      }
      .star--lit {
        color: #f5b301;
      }
      .star:disabled {
        cursor: default;
        opacity: 0.6;
      }
      .sr {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip-path: inset(50%);
      }
      .actions {
        display: flex;
        gap: var(--q-space-2);
      }
      .actions q-button {
        flex: 1;
      }
    `,
  ],
})
export class QRateCard {
  protected readonly LocaleKeys = LocaleKeys;

  protected readonly store = inject(SupportStore);
  private readonly i18n = inject(I18nService);

  protected readonly stars = [1, 2, 3, 4, 5];
  protected readonly open = signal(false);
  protected comment = '';

  /** Nothing picked / a low score / a happy one — the dialog's three hints. */
  protected hint(): string {
    const key =
      this.store.hint() === 'select'
        ? LocaleKeys.parentSettingsExtra.rateHintSelect
        : this.store.hint() === 'thanks'
          ? LocaleKeys.parentSettingsExtra.rateHintThanks
          : LocaleKeys.parentSettingsExtra.rateHintImprove;
    return this.i18n.t(key);
  }

  protected async submit(): Promise<void> {
    if (await this.store.sendRating(this.comment)) this.open.set(false);
  }

  /** "Later" leaves no rating behind, exactly like dismissing the dialog. */
  protected dismiss(): void {
    this.store.stars.set(0);
    this.store.notice.set(null);
    this.store.error.set(null);
    this.comment = '';
    this.open.set(false);
  }
}
