import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QLanguageSwitch } from '../../../ui/language-switch';
import { QSettingsGroup } from '../../../ui/settings-group';
import { QSettingsRow } from '../../../ui/settings-row';
import { AuthStore } from '../../auth/auth.store';
import { QRateCard } from '../../shared/support/rate-card';
import { ActiveChildStore } from '../data/active-child.store';
import { FamilyMember } from '../data/parent.models';
import { ParentRepository } from '../data/parent.repository';
import { QSettingsHeader } from './settings-header';

/**
 * `parent_settings_screen.dart`, minus the rows that would lead nowhere: no
 * dark-mode tile until the web has a theme switch. Every row here either
 * navigates to a built route, acts on the session, or sends to the server —
 * including the rate-app row, which posts to `app/rating` like the app's dialog.
 */
@Component({
  selector: 'q-parent-settings',
  imports: [
    TranslatePipe,
    QSettingsHeader,
    QSettingsGroup,
    QSettingsRow,
    QLanguageSwitch,
    QRateCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      <q-settings-header [childrenCount]="childrenCount()" />

      <q-settings-group [title]="LocaleKeys.parentSettings.sectionFamily | q">
        <q-settings-row
          [title]="LocaleKeys.parentFamily.title | q"
          [sub]="LocaleKeys.parentFamily.subtitle | q"
          icon="person"
          accent="#1E9E6B"
          [chevron]="true"
          [hasAction]="true"
          (pressed)="open('/parent/family')"
        />
        <q-settings-row
          [title]="LocaleKeys.common.notifications | q"
          [sub]="manageChildrenSub()"
          icon="notifications"
          accent="#D9A441"
          [chevron]="true"
          [hasAction]="true"
          (pressed)="open('/parent/notifications')"
        />
        @if (members().length > 0) {
          <ul class="members">
            @for (member of members(); track member.id) {
              <li>
                <span class="q-chip">{{ member.name }}</span>
              </li>
            }
          </ul>
        }
      </q-settings-group>

      <q-settings-group [title]="LocaleKeys.childApp.settingsGroupApp | q">
        <q-settings-row
          [title]="LocaleKeys.childApp.settingsLanguage | q"
          [sub]="langLabel()"
          icon="language"
        >
          <q-language-switch />
        </q-settings-row>
        <q-settings-row
          [title]="LocaleKeys.parentSettings.help | q"
          icon="help"
          accent="#2E7DD1"
          [chevron]="true"
          [hasAction]="true"
          (pressed)="open('/parent/help')"
        />
      </q-settings-group>

      <q-settings-group [title]="LocaleKeys.childApp.settingsGroupAccount | q">
        <q-settings-row
          [title]="LocaleKeys.parentSettings.personalInfo | q"
          icon="person"
          [chevron]="true"
          [hasAction]="true"
          (pressed)="open('/parent/account')"
        />
        <q-settings-row
          [title]="LocaleKeys.parentSecurity.title | q"
          icon="security"
          [chevron]="true"
          [hasAction]="true"
          (pressed)="open('/parent/security')"
        />
        <q-rate-card />
        <q-settings-row
          [title]="LocaleKeys.common.logout | q"
          icon="logout"
          accent="var(--q-error)"
          [chevron]="true"
          [hasAction]="true"
          (pressed)="logout()"
        />
      </q-settings-group>
    </main>
  `,
  styles: [
    `
      .members {
        list-style: none;
        display: flex;
        flex-wrap: wrap;
        gap: var(--q-space-2);
        padding: var(--q-space-3) 0 var(--q-space-1);
        margin: 0;
      }
    `,
  ],
})
export default class ParentSettingsScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly store = inject(ActiveChildStore);
  private readonly repository = inject(ParentRepository);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  protected readonly members = signal<readonly FamilyMember[]>([]);
  protected readonly childrenCount = computed(() => this.store.children().length);
  protected readonly manageChildrenSub = computed(() =>
    this.i18n.t(LocaleKeys.parentSettings.manageChildrenSub, {
      count: String(this.childrenCount()),
    }),
  );
  /** The Flutter label pair: Arabic name of the locale the user is reading in. */
  protected readonly langLabel = computed(() =>
    this.i18n.lang() === 'ar'
      ? this.i18n.t(LocaleKeys.childApp.settingsLanguageAr)
      : this.i18n.t(LocaleKeys.parentSettings.langEn),
  );

  async ngOnInit(): Promise<void> {
    await this.store.load();
    const result = await this.repository.familyMembers();
    if (result.ok) this.members.set(result.data);
  }

  protected open(path: string): void {
    void this.router.navigate([path]);
  }

  /** Same dialog text as the app; the server is told so the session epoch moves. */
  protected async logout(): Promise<void> {
    if (!confirm(this.i18n.t(LocaleKeys.parentSettings.logoutConfirmBody))) return;
    await this.auth.logout(LocaleKeys.common.loggingOut);
    await this.router.navigate(['/parent/login']);
  }
}
