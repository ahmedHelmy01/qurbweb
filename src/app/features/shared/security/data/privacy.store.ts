import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../../core/network/error-mapper';
import {
  DEFAULT_FLAGS,
  PrivacyField,
  PrivacyKeys,
  protectionLevel,
  protectedCount,
} from './security.models';
import { SecurityRepository } from './security.repository';

/**
 * The four privacy switches behind `me/settings`.
 *
 * `SecurityPrivacyScreen._set` in Flutter applies the flag first and pushes it,
 * then reverts on a failed call — a switch that lies about what the account is
 * doing is worse than no switch. The same rule holds here, and the server's echo
 * wins over the local guess when it answers.
 */
@Injectable({ providedIn: 'root' })
export class PrivacyStore {
  private readonly repository = inject(SecurityRepository);
  private readonly i18n = inject(I18nService);

  readonly flags = signal(DEFAULT_FLAGS);
  readonly loading = signal(false);
  readonly pushing = signal<PrivacyField | null>(null);
  readonly error = signal<string | null>(null);

  readonly onCount = computed(() => protectedCount(this.flags()));
  readonly level = computed(() => protectionLevel(this.onCount()));

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const result = await this.repository.settings();
    // A partial reply only updates the keys the server named.
    if (result.ok) this.flags.update((flags) => ({ ...flags, ...result.data }));
    else this.fail(result.error.message, LocaleKeys.parentSettingsExtra.errLoadSettings);
    this.loading.set(false);
  }

  /** Optimistic flip, real `PUT`, revert-plus-message when the server says no. */
  async set(field: PrivacyField, value: boolean): Promise<boolean> {
    const previous = this.flags()[field];
    this.flags.update((flags) => ({ ...flags, [field]: value }));
    this.pushing.set(field);
    this.error.set(null);

    const result = await this.repository.saveSettings(PrivacyKeys[field], value);
    this.pushing.set(null);

    if (result.ok) {
      this.flags.update((flags) => ({ ...flags, ...result.data }));
      return true;
    }
    this.flags.update((flags) => ({ ...flags, [field]: previous }));
    this.fail(result.error.message, LocaleKeys.parentSettingsExtra.errSaveSettings);
    return false;
  }

  private fail(message: string | null, fallback: LocaleKey): void {
    this.error.set(resolveMessage(message || this.i18n.t(fallback), this.i18n));
  }
}
