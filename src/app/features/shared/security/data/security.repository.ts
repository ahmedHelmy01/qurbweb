import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../../core/i18n/locale-keys';
import { callApi } from '../../../../core/network/call-api';
import { SecurityRemote } from './security.remote';
import { flagsFrom, parseDevices, parseSecurityLog } from './security.models';

/**
 * `shared_repository.dart:14-141`: the same six `me/*` calls with the same
 * fallback strings, so a failed security write reads identically in web and app.
 * Each answers an `ApiResult`, which is how a rejected switch push reaches the
 * store as a revert signal instead of a silent lie.
 */
@Injectable({ providedIn: 'root' })
export class SecurityRepository {
  private readonly remote = inject(SecurityRemote);

  private readonly errors = {
    loadSettings: LocaleKeys.parentSettingsExtra.errLoadSettings,
    saveSettings: LocaleKeys.parentSettingsExtra.errSaveSettings,
    password: LocaleKeys.parentSettingsExtra.errChangePassword,
    devices: LocaleKeys.parentSettingsExtra.errLoadDevices,
    detach: LocaleKeys.parentChildren.detachDeviceError,
    log: LocaleKeys.parentSettingsExtra.errLoadSecurityLog,
  };

  settings() {
    return callApi(this.remote.settings(), flagsFrom, this.errors.loadSettings);
  }

  saveSettings(key: string, value: boolean) {
    return callApi(this.remote.saveSettings({ [key]: value }), flagsFrom, this.errors.saveSettings);
  }

  changePassword(current: string, next: string) {
    return callApi(
      this.remote.changePassword({
        current_password: current,
        password: next,
        password_confirmation: next,
      }),
      () => true,
      this.errors.password,
    );
  }

  devices() {
    return callApi(this.remote.devices(), parseDevices, this.errors.devices);
  }

  detach(deviceId: string) {
    return callApi(this.remote.detach(deviceId), () => true, this.errors.detach);
  }

  securityLog() {
    return callApi(this.remote.securityLog(), parseSecurityLog, this.errors.log);
  }
}
