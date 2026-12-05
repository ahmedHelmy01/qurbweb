import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QLanguageSwitch } from '../../../ui/language-switch';
import { QSettingsGroup } from '../../../ui/settings-group';
import { QSettingsRow } from '../../../ui/settings-row';
import { AuthStore } from '../../auth/auth.store';
import { ChildChecklistStore } from '../data/checklist.store';
import { QChildOutboxCard } from './outbox-card';
import { QChildProfileCard } from './profile-card';

/**
 * `child_settings_screen.dart`. No dark-mode tile: the web theme is the flavor's
 * and a switch that changes nothing is not a switch. Every tile here either reads
 * the server profile, navigates to a built route or acts on the session — the two
 * "Fun" rows land on the achievements tab and on the child's future screen, which
 * is where the app pushes them from too.
 */
@Component({
  selector: 'q-child-settings',
  imports: [
    TranslatePipe,
    QChildProfileCard,
    QChildOutboxCard,
    QSettingsGroup,
    QSettingsRow,
    QLanguageSwitch,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      <q-child-profile-card
        [name]="name()"
        [age]="ageLabel()"
        [streak]="store.streak()"
        [avatar]="avatar()"
        (opened)="open('/child/account')"
      />

      <q-child-outbox-card />

      <q-settings-group [title]="LocaleKeys.childApp.settingsGroupMe | q">
        <q-settings-row [title]="LocaleKeys.common.name | q" [sub]="name() || DASH" icon="person" />
        <q-settings-row
          [title]="LocaleKeys.childApp.settingsAge | q"
          [sub]="ageLabel() || DASH"
          icon="star"
        />
        <q-settings-row
          [title]="LocaleKeys.childApp.settingsHomeAddress | q"
          [sub]="LocaleKeys.childApp.settingsHomeAddressSub | q"
          icon="home"
          [chevron]="true"
          [hasAction]="true"
          (pressed)="open('/child/home-address')"
        />
      </q-settings-group>

      <q-settings-group [title]="LocaleKeys.childApp.settingsGroupFun | q">
        <q-settings-row
          [title]="LocaleKeys.childApp.settingsAchievements | q"
          [sub]="funLine()"
          icon="star"
          accent="#EC4899"
          [chevron]="true"
          [hasAction]="true"
          (pressed)="open('/child/achievements')"
        />
        <q-settings-row
          [title]="LocaleKeys.childApp.futureTitle | q"
          [sub]="LocaleKeys.childApp.settingsFutureSub | q"
          icon="north-east"
          accent="#8B5CF6"
          [chevron]="true"
          [hasAction]="true"
          (pressed)="open('/child/future')"
        />
      </q-settings-group>

      <q-settings-group [title]="LocaleKeys.childApp.settingsGroupApp | q">
        <q-settings-row
          [title]="LocaleKeys.childApp.settingsLanguage | q"
          [sub]="langLabel()"
          icon="language"
        >
          <q-language-switch />
        </q-settings-row>
      </q-settings-group>

      <q-settings-group [title]="LocaleKeys.childApp.settingsGroupAccount | q">
        <q-settings-row
          [title]="LocaleKeys.childApp.settingsLogout | q"
          icon="logout"
          accent="var(--q-error)"
          [chevron]="true"
          [hasAction]="true"
          (pressed)="logout()"
        />
      </q-settings-group>
    </main>
  `,
})
export default class ChildSettingsScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly DASH = '—';

  private readonly store = inject(ChildChecklistStore);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  /** Server profile only — an empty name renders as a dash, never an invention. */
  protected readonly name = computed(() => this.store.profile()?.name ?? '');
  protected readonly avatar = computed(() => this.store.profile()?.avatar ?? '🧒');
  /** The server's own age label, else the years formatted with `age_years`. */
  protected readonly ageLabel = computed(() => {
    const profile = this.store.profile();
    if (!profile) return '';
    if (profile.age) return profile.age;
    return profile.years === null
      ? ''
      : this.i18n.t(LocaleKeys.childApp.ageYears, { years: `${profile.years}` });
  });
  /** The Flutter label pair: Arabic name of the locale the child reads in. */
  protected readonly langLabel = computed(() =>
    this.i18n.lang() === 'ar' ? this.i18n.t(LocaleKeys.childApp.settingsLanguageAr) : 'English',
  );

  /** The tile says "🔥 N days in a row" only once the server reports a streak. */
  protected readonly funLine = computed(() => {
    const streak = this.store.streak();
    return streak > 0
      ? this.i18n.t(LocaleKeys.childApp.settingsAchievementsStreak, { days: String(streak) })
      : this.i18n.t(LocaleKeys.childApp.settingsAchievementsStart);
  });

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected open(path: string): void {
    void this.router.navigate([path]);
  }

  /**
   * Same dialog text as the app. `AuthStore.logout` clears the session and the
   * bound device id, so the next redeem-code is not linked to this child.
   */
  protected async logout(): Promise<void> {
    if (!confirm(this.i18n.t(LocaleKeys.parentSettingsExtra.logoutBody))) return;
    await this.auth.logout(LocaleKeys.childApp.settingsLogout);
    await this.router.navigate(['/child/login']);
  }
}
