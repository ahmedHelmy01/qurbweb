import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QCodeBox } from '../../../ui/code-box';
import { QField } from '../../../ui/field';
import { QSectionTitle } from '../../../ui/section-title';
import { FamilyStore } from './data/family.store';

/**
 * `GET + POST + DELETE api/v1/family/co-parent-invite`. The app only ever let a
 * second parent *redeem* a code (`auth/co-parent/accept`); nobody could make
 * one. This card is the other half: the code it hands out is the code the join
 * screen accepts, and cancelling it is a real call.
 */
@Component({
  selector: 'q-co-parent-card',
  imports: [ReactiveFormsModule, TranslatePipe, QButton, QCodeBox, QField, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-card sheet">
      <q-section-title
        [title]="LocaleKeys.parentFamily.inviteSection | q"
        [sub]="LocaleKeys.parentFamily.inviteHint | q"
      />

      @if (invite(); as invite) {
        <q-code-box [code]="invite.code" />

        <ul class="meta">
          @if (invite.email) {
            <li>
              <span class="q-muted">{{ LocaleKeys.parentFamily.invitedFor | q }}</span>
              <strong>{{ invite.email }}</strong>
            </li>
          }
          @if (expiry()) {
            <li>
              <span class="q-muted">{{ LocaleKeys.parentFamily.inviteExpires | q }}</span>
              <strong>{{ expiry() }}</strong>
            </li>
          }
          @if (invite.status) {
            <li>
              <span class="q-chip">{{ invite.status }}</span>
            </li>
          }
        </ul>

        <q-button variant="outline" [loading]="store.inviteBusy()" (pressed)="cancel()">
          {{ LocaleKeys.parentFamily.inviteCancel | q }}
        </q-button>
      } @else {
        <form class="row" [formGroup]="form" (ngSubmit)="generate()">
          <q-field
            formControlName="email"
            type="email"
            icon="email"
            autocomplete="off"
            [placeholder]="LocaleKeys.parentFamily.inviteEmail | q"
            (enterPressed)="generate()"
          />
          <q-button type="submit" variant="gradient" [block]="false" [loading]="store.inviteBusy()">
            {{ LocaleKeys.parentFamily.inviteGenerate | q }}
          </q-button>
        </form>
      }

      @if (done(); as message) {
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
      .meta {
        list-style: none;
        display: flex;
        flex-wrap: wrap;
        gap: var(--q-space-2) var(--q-space-4);
        margin: 0;
        padding: 0;
        font-size: var(--q-size-sm);
      }
      .meta li {
        display: flex;
        gap: 6px;
      }
    `,
  ],
})
export class QCoParentCard implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  protected readonly store = inject(FamilyStore);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly i18n = inject(I18nService);

  protected readonly done = signal<string | null>(null);

  protected readonly invite = computed(() => this.store.invite());

  /** Only a stamp the browser can read is worth a row on the card. */
  protected readonly expiry = computed(() => {
    const stamp = this.invite()?.expiresAt ?? '';
    const ms = Date.parse(stamp);
    return Number.isFinite(ms) ? new Date(ms).toLocaleString(this.i18n.lang()) : '';
  });

  protected readonly form = this.formBuilder.group({ email: [''] });

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected async generate(): Promise<void> {
    this.done.set(null);
    if (!(await this.store.generateInvite(this.form.controls.email.value))) return;

    this.form.controls.email.reset('');
    this.done.set(this.i18n.t(LocaleKeys.parentFamily.inviteCreated));
  }

  protected async cancel(): Promise<void> {
    this.done.set(null);
    if (!(await this.store.cancelInvite())) return;
    this.done.set(this.i18n.t(LocaleKeys.parentFamily.inviteCancelled));
  }
}
