import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QBackBar } from '../../../ui/back-bar';
import { QPageHeader } from '../../../ui/page-header';
import { QDevicesCard } from './devices-card';
import { QPasswordCard } from './password-card';
import { QPrivacyCard } from './privacy-card';

/**
 * `security_privacy_screen.dart`: the six `me/*` services on one page — the four
 * privacy switches (`me/settings` GET/PUT), the password change (`me/password`
 * PUT) and the activity group (`me/devices`, `me/security`, plus the
 * `devices/{id}` DELETE the device rows expose).
 */
@Component({
  selector: 'q-security-screen',
  imports: [TranslatePipe, QBackBar, QPageHeader, QPrivacyCard, QPasswordCard, QDevicesCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-back-bar backHref="/parent/settings" />

    <main class="q-page q-stack">
      <q-page-header [title]="LocaleKeys.parentSecurity.title | q" />
      <q-privacy-card />
      <q-password-card />
      <q-devices-card />
    </main>
  `,
})
export default class SecurityScreen {
  protected readonly LocaleKeys = LocaleKeys;
}
