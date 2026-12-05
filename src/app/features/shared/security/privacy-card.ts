import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QErrorBox } from '../../../ui/error-box';
import { QSettingsGroup } from '../../../ui/settings-group';
import { QSettingsRow } from '../../../ui/settings-row';
import { QSwitch } from '../../../ui/switch';
import { PrivacyField, PrivacyKeys } from './data/security.models';
import { PrivacyStore } from './data/privacy.store';

/**
 * `SecurityPrivacyScreen` minus the device-only tiles: the four `me/settings`
 * switches under one hero that counts them. `kAutoLockDelay` is one minute in
 * the app, so the subtitle is the `_one` variant there and here.
 */
@Component({
  selector: 'q-privacy-card',
  imports: [TranslatePipe, QErrorBox, QSettingsGroup, QSettingsRow, QSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-card hero" [class.hero--full]="store.onCount() === total">
      <strong>{{ levelLabel() }}</strong>
      <span>{{ countLabel() }}</span>
    </section>

    <q-settings-group [title]="LocaleKeys.parentSecurity.groupSecurity | q">
      @for (row of rows; track row.field) {
        <q-settings-row
          [title]="row.title | q"
          [sub]="row.subtitle | q"
          [icon]="row.icon"
          [accent]="row.accent"
        >
          <q-switch
            [checked]="store.flags()[row.field]"
            [busy]="store.pushing() === row.field"
            [label]="row.title | q"
            (toggled)="set(row.field, $event)"
          />
        </q-settings-row>
      }
    </q-settings-group>

    @if (store.error(); as message) {
      <q-error-box [text]="message" />
    }
  `,
  styles: [
    `
      .hero {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: var(--q-space-4);
        background: linear-gradient(
          135deg,
          color-mix(in srgb, var(--q-primary) 16%, var(--q-surface)),
          var(--q-surface)
        );
      }
      .hero strong {
        font-size: var(--q-size-lg);
        font-weight: 900;
        color: var(--q-text);
      }
      .hero span {
        font-size: var(--q-size-sm);
        font-weight: 700;
        color: var(--q-text-secondary);
      }
      .hero--full strong {
        color: var(--q-success);
      }
    `,
  ],
})
export class QPrivacyCard implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  protected readonly store = inject(PrivacyStore);
  private readonly i18n = inject(I18nService);

  protected readonly total = Object.keys(PrivacyKeys).length;

  /** The four tiles of the Flutter screen, in the same order and same tints. */
  protected readonly rows: readonly {
    field: PrivacyField;
    title: (typeof LocaleKeys.parentSecurity)[keyof typeof LocaleKeys.parentSecurity];
    subtitle: (typeof LocaleKeys.parentSecurity)[keyof typeof LocaleKeys.parentSecurity];
    icon: string;
    accent: string;
  }[] = [
    {
      field: 'biometric',
      title: LocaleKeys.parentSecurity.biometricTitle,
      subtitle: LocaleKeys.parentSecurity.biometricSubtitle,
      icon: 'security',
      accent: 'var(--q-primary)',
    },
    {
      field: 'autoLock',
      // `kAutoLockDelay` is a minute, so the app prints the `_one` subtitle.
      title: LocaleKeys.parentSecurity.autoLockTitle,
      subtitle: LocaleKeys.parentSecurity.autoLockSubtitleOne,
      icon: 'lock',
      accent: '#2E7DD1',
    },
    {
      field: 'hideContent',
      title: LocaleKeys.parentSecurity.hideNotificationsTitle,
      subtitle: LocaleKeys.parentSecurity.hideNotificationsSubtitle,
      icon: 'notifications',
      accent: '#D9A441',
    },
    {
      field: 'autoLocation',
      title: LocaleKeys.parentSecurity.autoLocationTitle,
      subtitle: LocaleKeys.parentSecurity.autoLocationSubtitle,
      icon: 'location',
      accent: '#1E9E6B',
    },
  ];

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected levelLabel(): string {
    const key =
      this.store.level() === 'high'
        ? LocaleKeys.parentSecurity.levelHigh
        : this.store.level() === 'medium'
          ? LocaleKeys.parentSecurity.levelMedium
          : LocaleKeys.parentSecurity.levelLow;
    return this.i18n.t(key);
  }

  /** `SecurityHeroCard`: all four on gets its own line, anything else counts. */
  protected countLabel(): string {
    const on = this.store.onCount();
    if (on === this.total) return this.i18n.t(LocaleKeys.parentSecurity.allProtectionsOn);
    return this.i18n.t(LocaleKeys.parentSecurity.protectionsPartial, {
      on: String(on),
      total: String(this.total),
    });
  }

  /** The store owns the optimistic flip; this only forwards the tap. */
  protected set(field: PrivacyField, value: boolean): Promise<boolean> {
    return this.store.set(field, value);
  }
}
