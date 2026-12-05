import { ChangeDetectionStrategy, Component, EventEmitter, Output, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QField } from '../../../ui/field';
import { QSectionTitle } from '../../../ui/section-title';
import { Place } from '../data/parent.models';
import { QPlaceRow } from './place-row';
import { PLACE_LABELS } from './place-labels';

type Body = Record<string, unknown>;

/**
 * `parent_location.saved_places` plus the «مكان جديد» sheet: the list, the
 * delete, and the add form with the same lat/lng bounds the endpoint enforces.
 */
@Component({
  selector: 'q-places-panel',
  imports: [TranslatePipe, FormsModule, QButton, QField, QPlaceRow, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-section-title
      [title]="LocaleKeys.parentLocation.savedPlaces | q"
      [action]="LocaleKeys.parentLocation.addPlaceAction | q"
      (actionPressed)="open.set(!open())"
    />

    @if (places().length === 0) {
      <div class="q-card q-empty">
        <span class="q-empty__emoji" aria-hidden="true">🏠</span>
        <span>{{ LocaleKeys.parentLocation.noPlaces | q }}</span>
      </div>
    }

    <div class="list">
      @for (place of places(); track place.id) {
        <q-place-row [place]="place" (remove)="remove.emit($event)" />
      }
    </div>

    @if (open()) {
      <form class="q-card form" (ngSubmit)="submit()">
        <h4>{{ LocaleKeys.parentLocation.newPlaceTitle | q }}</h4>

        <label class="pick">
          <span>{{ LocaleKeys.parentLocation.placeTypeLabel | q }}</span>
          <select [(ngModel)]="label" name="label">
            @for (option of LABELS; track option[0]) {
              <option [value]="option[0]">{{ option[1] | q }}</option>
            }
          </select>        </label>

        <q-field
          [placeholder]="LocaleKeys.parentLocation.placeNameHint | q"
          [serverError]="errors()['name'] ?? null"
          [(ngModel)]="name"
          name="name"
        />
        <div class="pair">
          <q-field
            [placeholder]="LocaleKeys.parentLocation.latHint | q"
            [serverError]="errors()['lat'] ?? null"
            [(ngModel)]="lat"
            name="lat"
          />
          <q-field
            [placeholder]="LocaleKeys.parentLocation.lngHint | q"
            [serverError]="errors()['lng'] ?? null"
            [(ngModel)]="lng"
            name="lng"
          />
        </div>

        <q-button variant="gradient" type="submit" [loading]="busy()">
          {{ LocaleKeys.parentLocation.addPlaceBtn | q }}
        </q-button>
      </form>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .form {
        margin: 0;
        padding: 0;
      }
      .list {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
      .form {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .form h4 {
        margin: 0;
        font-size: var(--q-size-lg);
        font-weight: 900;
      }
      .pair {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--q-space-2);
      }
      .pick {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: var(--q-size-sm);
        font-weight: 700;
        color: var(--q-text-secondary);
      }
      .pick select {
        min-height: var(--q-field-height);
        padding-inline: var(--q-space-3);
        border-radius: var(--q-radius);
        border: 1.5px solid var(--q-border);
        background: var(--q-field-fill);
        color: var(--q-text);
        font: inherit;
      }
    `,
  ],
})
export class QPlacesPanel {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly LABELS = PLACE_LABELS;

  readonly places = input.required<readonly Place[]>();
  readonly busy = input(false);

  protected open = signal(false);
  protected name = '';
  protected lat = '';
  protected lng = '';
  protected label: string = 'home';
  protected errors = signal<Record<string, string>>({});

  @Output() readonly add = new EventEmitter<Body>();
  @Output() readonly remove = new EventEmitter<string>();

  /** The screen calls this once the server has accepted the new place. */
  clear(): void {
    this.name = '';
    this.lat = '';
    this.lng = '';
    this.errors.set({});
    this.open.set(false);
  }

  /** Client checks mirror the endpoint's bounds so the form fails fast. */
  protected submit(): void {
    const errors: Record<string, string> = {};
    if (this.name.trim() === '') errors['name'] = LocaleKeys.parentLocation.nameRequired;
    const lat = Number(this.lat);
    const lng = Number(this.lng);
    if (this.lat.trim() === '' || this.lng.trim() === '' || !Number.isFinite(lat) || !Number.isFinite(lng))
      errors['lat'] = LocaleKeys.parentLocation.coordsNumbersOnly;
    else if (lat < -90 || lat > 90) errors['lat'] = LocaleKeys.parentLocation.latRange;
    else if (lng < -180 || lng > 180) errors['lng'] = LocaleKeys.parentLocation.lngRange;

    this.errors.set(errors);
    if (Object.keys(errors).length > 0) return;

    this.add.emit({ name: this.name.trim(), label: this.label, latitude: lat, longitude: lng });
  }
}
