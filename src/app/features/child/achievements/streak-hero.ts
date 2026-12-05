import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QSectionTitle } from '../../../ui/section-title';
import { AchievementsSummary } from '../data/child.models';

/**
 * `achievement_streak_hero.dart`: the four numbers the server reported above the
 * badge grid. A tile the backend did not answer stays hidden instead of showing
 * a locally counted figure, so an all-null summary leaves the hero out entirely.
 */
@Component({
  selector: 'q-streak-hero',
  imports: [TranslatePipe, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (tiles().length > 0) {
      <section class="q-card hero">
        <q-section-title [title]="LocaleKeys.childApp.streakTitle | q" />
        <div class="grid">
          @for (tile of tiles(); track tile.value) {
            <div class="tile" [class.tile--lead]="tile.lead">
              <span class="value">{{ tile.value }}</span>
              @if (tile.label) {
                <span class="label">{{ tile.label | q }}</span>
              }
            </div>
          }
        </div>
      </section>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .hero {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
        gap: var(--q-space-3);
      }
      .tile {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-1);
        padding: var(--q-space-3);
        border-radius: var(--q-radius-sm);
        background: var(--q-field-fill);
      }
      .tile--lead {
        background: var(--q-gradient-brand);
      }
      .tile--lead .value,
      .tile--lead .label {
        color: var(--q-text-on-primary);
      }
      .value {
        font-size: var(--q-size-xl);
        font-weight: 900;
        color: var(--q-primary-dark);
      }
      .label {
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-text-secondary);
      }
    `,
  ],
})
export class QStreakHero {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly i18n = inject(I18nService);

  readonly summary = input.required<AchievementsSummary>();

  /** `streak_days_value` is the app's own phrasing for a day count. */
  private readonly days = (value: number): string =>
    this.i18n.t(LocaleKeys.childApp.streakDaysValue, { days: String(value) });

  /** A tile the server did not answer stays out of the grid. */
  protected readonly tiles = computed<readonly HeroTile[]>(() => {
    const row = this.summary();
    const found: HeroTile[] = [];
    // The streak is the hero's own figure — the card is already titled after it.
    if (row.currentStreak !== null)
      found.push({ value: this.days(row.currentStreak), label: null, lead: true });
    if (row.points !== null)
      found.push({
        value: String(row.points),
        label: LocaleKeys.childApp.achievementsPoints,
        lead: false,
      });
    if (row.longestStreak !== null)
      found.push({
        value: this.days(row.longestStreak),
        label: LocaleKeys.childApp.streakBestLabel,
        lead: false,
      });
    if (row.activeDays !== null)
      found.push({
        value: this.days(row.activeDays),
        label: LocaleKeys.childApp.streakActiveDaysLabel,
        lead: false,
      });
    if (row.level !== null)
      found.push({
        value: String(row.level),
        label: LocaleKeys.childApp.achievementsTier,
        lead: false,
      });
    return found;
  });
}

interface HeroTile {
  readonly value: string;
  /** `null` when the card's own title already names the figure. */
  readonly label: LocaleKey | null;
  readonly lead: boolean;
}
