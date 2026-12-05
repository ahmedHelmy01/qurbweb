import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QMeter } from '../../../ui/meter';
import { QSectionTitle } from '../../../ui/section-title';
import { AchievementBadge } from '../data/child.models';

/**
 * `achievement_badge_card.dart`: the grid the server filled. A locked badge shows
 * the progress the backend reported and nothing else — no bar and no numbers when
 * `criteria_value` is missing, because an invented target would be a lie.
 */
@Component({
  selector: 'q-badge-grid',
  imports: [TranslatePipe, QMeter, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-stack">
      <q-section-title [title]="LocaleKeys.childApp.achievementsBadgesTitle | q" />
      @if (badges().length === 0) {
        <p class="q-empty">{{ LocaleKeys.childApp.achievementsNoBadges | q }}</p>
      } @else {
        <div class="grid">
          @for (badge of badges(); track badge.id) {
            <article class="q-card badge" [class.badge--locked]="!badge.unlocked">
              <span class="emoji">{{ badge.emoji || (defaultEmoji | q) }}</span>
              <h5>{{ badge.title }}</h5>
              @if (badge.subtitle) {
                <p class="sub">{{ badge.subtitle }}</p>
              }
              @if (badge.progress !== null) {
                <q-meter [percent]="percent(badge)" />
                <p class="line">{{ line(badge) }}</p>
              }
              <span class="state">{{ state(badge) }}</span>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: var(--q-space-3);
      }
      .badge {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
        text-align: center;
      }
      .badge--locked {
        opacity: 0.62;
      }
      .emoji {
        font-size: var(--q-size-2xl);
        line-height: 1;
      }
      .badge h5 {
        margin: 0;
        font-size: var(--q-size-sm);
        font-weight: 900;
        color: var(--q-text);
      }
      .sub {
        margin: 0;
        font-size: var(--q-size-xs);
        color: var(--q-text-secondary);
      }
      .line {
        margin: 0;
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-text-hint);
      }
      .state {
        font-size: var(--q-size-xs);
        font-weight: 900;
        color: var(--q-success);
      }
      .badge--locked .state {
        color: var(--q-text-hint);
      }
    `,
  ],
})
export class QBadgeGrid {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly defaultEmoji = LocaleKeys.childApp.achievementsBadgeDefault;

  private readonly i18n = inject(I18nService);

  readonly badges = input.required<readonly AchievementBadge[]>();

  protected percent = (badge: AchievementBadge): number => Math.round((badge.progress ?? 0) * 100);

  /** Which of the three progress phrasings this criterion uses. */
  protected line(badge: AchievementBadge): string {
    const args = { have: String(badge.have ?? 0), need: String(badge.need ?? 0) };
    const key =
      badge.criteriaType === 'points'
        ? LocaleKeys.childApp.achievementsProgressPoints
        : badge.criteriaType === 'streak' || badge.criteriaType === 'active_days'
          ? LocaleKeys.childApp.achievementsProgressDays
          : LocaleKeys.childApp.achievementsProgressPlain;
    return this.i18n.t(key, args);
  }

  protected state(badge: AchievementBadge): string {
    return this.i18n.t(
      badge.unlocked
        ? LocaleKeys.childApp.achievementsUnlocked
        : LocaleKeys.childApp.achievementsLocked,
    );
  }
}
