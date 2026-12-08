import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { timeAgo } from '../../../core/i18n/time-ago';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Achievement } from '../data/parent.models';

/**
 * `parent_home.moments_section` — the badges the server unlocked for one child,
 * with the moment they were earned. Empty state is the Flutter copy, not a
 * placeholder grid.
 */
@Component({
  selector: 'q-moments',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (items().length === 0) {
      <div class="q-card q-empty">
        <span class="q-empty__emoji" aria-hidden="true">✨</span>
        <span>{{ LocaleKeys.parentDashboard.momentsEmpty | q }}</span>
      </div>
    }

    <ul class="grid">
      @for (badge of items(); track badge.id) {
        <li class="q-card tile">
          <span class="emoji" aria-hidden="true">{{ badge.iconEmoji }}</span>
          <strong>{{ badge.title }}</strong>
          @if (badge.subtitle) {
            <span class="q-muted sub">{{ badge.subtitle }}</span>
          }
          @if (badge.unlockedAt) {
            <span class="when">{{ when(badge.unlockedAt) }}</span>
          }
        </li>
      }
    </ul>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .grid {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: var(--q-space-3);
      }
      .tile {
        display: flex;
        flex-direction: column;
        gap: 4px;
        text-align: center;
        align-items: center;
        justify-content: center;
      }
      .emoji {
        font-size: 34px;
        line-height: 1;
      }
      .tile strong {
        font-size: 15px;
        font-weight: 900;
        line-height: 1.35;
      }
      .sub,
      .when {
        font-size: 12.5px;
      }
      .when {
        color: var(--q-text-hint);
      }
    `,
  ],
})
export class QMoments {
  private readonly i18n = inject(I18nService);

  readonly items = input<readonly Achievement[]>([]);
  protected readonly LocaleKeys = LocaleKeys;

  protected readonly when = (iso: string | null): string => timeAgo(iso, this.i18n);
}
