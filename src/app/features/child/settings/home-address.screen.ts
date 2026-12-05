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
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { resolveMessage } from '../../../core/network/error-mapper';
import { BrowserLocation, GeoFix, geoFailureMessage } from '../../../core/geo/browser-location';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QField } from '../../../ui/field';
import { QBackBar } from '../../../ui/back-bar';
import { QPageHeader } from '../../../ui/page-header';
import { ChildRepository } from '../data/child.repository';

type Body = Record<string, unknown>;

/**
 * `child_home_address_screen.dart` — عنوان بيتي. The fields start from whatever
 * `GET /child/places` already stores, and the address only counts once
 * `POST /child/places/home` lands: no success line before the server agrees.
 */
@Component({
  selector: 'q-child-home-address',
  imports: [ReactiveFormsModule, TranslatePipe, QBackBar, QPageHeader, QErrorBox, QButton, QField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-back-bar backHref="/child/settings" />

    <main class="q-page q-stack">
      <q-page-header [title]="LocaleKeys.childApp.homeAddressTitle | q" />

      @if (error(); as message) {
        <q-error-box [text]="message" />
      }
      @if (saved(); as note) {
        <p class="q-banner q-banner--success" role="status">{{ note }}</p>
      }

      <p class="q-card desc">{{ LocaleKeys.childApp.homeAddressHeroDesc | q }}</p>

      <q-button
        icon="my-location"
        [loading]="locating()"
        [disabled]="locating()"
        (pressed)="grab()"
      >
        {{ grabLabel() | q }}
      </q-button>
      <p class="q-hint center">
        {{
          (coords() ? LocaleKeys.childApp.homeAddressLearned : LocaleKeys.childApp.homeAddressHint)
            | q
        }}
      </p>

      <form [formGroup]="form" class="q-stack">
        @for (field of fields; track field.key) {
          <q-field [formControlName]="field.key" [placeholder]="field.label | q" />
        }
      </form>

      <q-button [loading]="saving()" [disabled]="saving()" (pressed)="save()">
        {{ saveLabel() | q }}
      </q-button>
    </main>
  `,
  styles: [
    `
      .desc {
        font-size: var(--q-size-sm);
        line-height: 1.6;
      }
      .center {
        text-align: center;
      }
    `,
  ],
})
export default class ChildHomeAddressScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly repository = inject(ChildRepository);
  private readonly browser = inject(BrowserLocation);
  private readonly i18n = inject(I18nService);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly form = this.formBuilder.group({
    street: [''],
    building: [''],
    apartment: [''],
    floor: [''],
  });

  /** The Dart fields carry no leading icon, so neither do these. */
  protected readonly fields = [
    { key: 'street', label: LocaleKeys.childApp.addressStreet },
    { key: 'building', label: LocaleKeys.childApp.addressBuilding },
    { key: 'apartment', label: LocaleKeys.childApp.addressApartment },
    { key: 'floor', label: LocaleKeys.childApp.addressFloor },
  ] as const;

  protected readonly locating = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly saved = signal<string | null>(null);
  protected readonly coords = signal<GeoFix | null>(null);

  protected readonly grabLabel = computed((): LocaleKey =>
    this.locating() ? LocaleKeys.childApp.locating : LocaleKeys.childApp.homeAddressGrabBtn,
  );
  protected readonly saveLabel = computed((): LocaleKey =>
    this.saving() ? LocaleKeys.childApp.savingAddress : LocaleKeys.childApp.homeAddressSaveBtn,
  );

  async ngOnInit(): Promise<void> {
    const places = await this.repository.places();
    if (!places.ok) return;
    const home =
      places.data.find((place) => place.isHome && place.lat !== null && place.lng !== null) ??
      (places.data.length === 1 && places.data[0].lat !== null ? places.data[0] : null);
    if (!home || home.lat === null || home.lng === null) return;
    this.coords.set({ latitude: home.lat, longitude: home.lng });
    if (this.form.value.street === '' && home.label !== '') {
      this.form.patchValue({ street: home.label });
    }
  }

  /** The browser prompt is the web twin of the Flutter permission dialog. */
  protected async grab(): Promise<void> {
    if (this.locating()) return;
    this.locating.set(true);
    this.error.set(null);
    const result = await this.browser.current();
    this.locating.set(false);
    if (!result.ok) {
      this.error.set(geoFailureMessage(result.reason, this.i18n));
      return;
    }
    this.coords.set(result.fix);
  }

  /** Only filled parts go on the wire, exactly like the Dart body builder. */
  protected async save(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set(null);
    this.saved.set(null);

    const body: Body = {};
    const fix = this.coords();
    if (fix) {
      body['latitude'] = fix.latitude;
      body['longitude'] = fix.longitude;
    }
    for (const { key } of this.fields) {
      const value = (this.form.value[key] ?? '').trim();
      if (value !== '') body[key] = value;
    }

    const result = await this.repository.saveHomeAddress(body);
    this.saving.set(false);
    if (!result.ok) {
      this.error.set(
        resolveMessage(
          result.error.message || this.i18n.t(LocaleKeys.childApp.errAddressSave),
          this.i18n,
        ),
      );
      return;
    }
    this.saved.set(this.i18n.t(LocaleKeys.childApp.homeAddressSaved));
  }
}
