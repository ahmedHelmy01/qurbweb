import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { SessionStore } from '../../../core/session/session-store';

/**
 * `settings_header_card.dart`: the gradient card with the parent's own avatar,
 * the settings title and the real children count in the subtitle — the digit
 * comes from `GET /children`, never from a demo constant.
 */
@Component({
  selector: 'q-settings-header',
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="q-hero me">
      <span class="avatar" aria-hidden="true">{{ avatar() }}</span>
      <span class="lines">
        <strong>{{ LocaleKeys.common.settings | q }}</strong>
        <span class="sub">{{ subtitle() }}</span>
      </span>
      <a class="edit" routerLink="/parent/account" [attr.aria-label]="LocaleKeys.parentSettings.personalInfo | q">
        <span aria-hidden="true">✏️</span>
      </a>
    </header>
  `,
  styles: [
    `
      .me {
        display: flex;
        align-items: center;
        gap: var(--q-space-4);
      }
      .avatar {
        display: grid;
        place-items: center;
        flex: none;
        inline-size: 58px;
        block-size: 58px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.2);
        font-size: 28px;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
        flex: 1;
      }
      .lines strong {
        font-size: var(--q-size-lg);
        font-weight: 900;
      }
      .sub {
        font-size: var(--q-size-xs);
        opacity: 0.85;
      }
      .edit {
        display: grid;
        place-items: center;
        flex: none;
        inline-size: 36px;
        block-size: 36px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.18);
        text-decoration: none;
        font-size: 16px;
      }
    `,
  ],
})
export class QSettingsHeader {
  private readonly i18n = inject(I18nService);
  private readonly sessions = inject(SessionStore);

  readonly childrenCount = input(0);

  protected readonly LocaleKeys = LocaleKeys;
  protected readonly avatar = computed(() => this.sessions.session()?.avatarEmoji ?? '👨');
  protected readonly subtitle = computed(() =>
    this.i18n.t(LocaleKeys.parentSettings.profileSubtitle, { count: String(this.childrenCount()) }),
  );
}
