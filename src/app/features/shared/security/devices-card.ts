import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QSectionTitle } from '../../../ui/section-title';
import { QSettingsGroup } from '../../../ui/settings-group';
import { QSettingsRow } from '../../../ui/settings-row';
import { DevicesStore } from './data/devices.store';
import { MyDevice } from './data/security.models';

/**
 * `DevicesTile` + `LastLoginTile` opened up: the app shows the two counts as
 * chips, the web has room to list the sessions behind the count — which is also
 * where `DELETE devices/{id}` gets used. The current browser session is the one
 * row the server refuses to detach, so it carries no button.
 */
@Component({
  selector: 'q-devices-card',
  imports: [TranslatePipe, QButton, QErrorBox, QSectionTitle, QSettingsGroup, QSettingsRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-settings-group [title]="LocaleKeys.parentSecurity.groupActivity | q">
      <q-settings-row
        [title]="LocaleKeys.parentSecurity.lastLogin | q"
        [sub]="lastLogin()"
        icon="logout"
        accent="#1E9E6B"
      />
    </q-settings-group>

    <section class="q-stack">
      <q-section-title
        [title]="LocaleKeys.parentSecurity.trustedDevices | q"
        [sub]="countLabel()"
      />
      @if (store.devices().length > 0) {
        <ul class="rows">
          @for (device of store.devices(); track device.id) {
            <li class="q-card row">
              <span class="who">
                <strong>{{ device.name }}</strong>
                <span class="q-hint">{{ meta(device) }}</span>
                @if (device.ip) {
                  <span class="q-hint">{{ LocaleKeys.security.ip | q }} {{ device.ip }}</span>
                }
              </span>
              @if (device.current) {
                <span class="q-chip">{{ LocaleKeys.parentSecurity.logged | q }}</span>
              } @else {
                <q-button
                  variant="outline"
                  [block]="false"
                  [loading]="store.detaching() === device.id"
                  (pressed)="detach(device.id)"
                >
                  {{ LocaleKeys.security.detach | q }}
                </q-button>
              }
            </li>
          }
        </ul>
        @if (detached(); as message) {
          <p class="q-banner q-banner--success" role="status">{{ message }}</p>
        }
      } @else if (!store.loading()) {
        <p class="q-muted">{{ LocaleKeys.security.devicesEmpty | q }}</p>
      }
    </section>

    @if (store.error(); as message) {
      <q-error-box [text]="message" />
    }
  `,
  styles: [
    `
      .rows {
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
        margin: 0;
        padding: 0;
      }
      .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--q-space-3);
        padding: var(--q-space-3) var(--q-space-4);
      }
      .who {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .who strong {
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
      }
    `,
  ],
})
export class QDevicesCard implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  protected readonly store = inject(DevicesStore);
  private readonly i18n = inject(I18nService);

  /** `Device detached ✅`, shown once the server has dropped the row. */
  protected readonly detached = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  /** `DevicesTile`: the count is the value the app prints. */
  protected countLabel(): string {
    return this.i18n.t(LocaleKeys.parentSecurity.devicesCount, {
      count: String(this.store.count()),
    });
  }

  /** `LastLoginTile` prints the newest login stamp, or an em dash when the log is empty. */
  protected lastLogin(): string {
    const stamp = this.store.lastLogin();
    if (stamp === null) return '—';
    return new Date(stamp).toLocaleString(this.i18n.lang());
  }

  protected meta(device: MyDevice): string {
    const seen = device.lastSeen
      ? ` · ${this.i18n.t(LocaleKeys.security.lastSeen)} ${new Date(device.lastSeen).toLocaleString(this.i18n.lang())}`
      : '';
    return `${device.platform || '—'}${seen}`;
  }

  protected async detach(deviceId: string): Promise<void> {
    if (!(await this.store.detach(deviceId))) return;
    this.detached.set(this.i18n.t(LocaleKeys.security.detachDone));
  }
}
