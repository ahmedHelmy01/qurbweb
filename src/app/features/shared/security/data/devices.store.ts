import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../../core/network/error-mapper';
import { MyDevice, SecurityEvent, lastLoginAt } from './security.models';
import { SecurityRepository } from './security.repository';

/**
 * `me/devices` + `me/security`: the sessions the account has, and the events it
 * recorded. Both reads belong to one screen, so one store loads them together and
 * a detach re-reads only the device list — never the log.
 */
@Injectable({ providedIn: 'root' })
export class DevicesStore {
  private readonly repository = inject(SecurityRepository);
  private readonly i18n = inject(I18nService);

  readonly devices = signal<readonly MyDevice[]>([]);
  readonly events = signal<readonly SecurityEvent[]>([]);
  readonly loading = signal(false);
  readonly detaching = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly count = computed(() => this.devices().length);
  /** `LastLoginTile`: the newest login event, or nothing when the log has none. */
  readonly lastLogin = computed(() => lastLoginAt(this.events()));

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const [rows, log] = await Promise.all([
      this.repository.devices(),
      this.repository.securityLog(),
    ]);
    if (rows.ok) this.devices.set(rows.data);
    if (log.ok) this.events.set(log.data);
    this.fail(
      rows.ok ? (log.ok ? null : log.error.message) : rows.error.message,
      rows.ok
        ? LocaleKeys.parentSettingsExtra.errLoadSecurityLog
        : LocaleKeys.parentSettingsExtra.errLoadDevices,
    );
    this.loading.set(false);
  }

  /** The row leaves the list only once the server has agreed to drop it. */
  async detach(deviceId: string): Promise<boolean> {
    this.detaching.set(deviceId);
    const result = await this.repository.detach(deviceId);
    this.detaching.set(null);
    if (!result.ok) {
      this.fail(result.error.message, LocaleKeys.parentChildren.detachDeviceError);
      return false;
    }
    const reread = await this.repository.devices();
    if (reread.ok) this.devices.set(reread.data);
    return true;
  }

  private fail(message: string | null, fallback: LocaleKey): void {
    if (message === null) return;
    this.error.set(resolveMessage(message || this.i18n.t(fallback), this.i18n));
  }
}
