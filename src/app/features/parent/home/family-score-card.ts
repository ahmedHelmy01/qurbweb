import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QPulse } from '../../../ui/pulse';

/**
 * `FamilyScoreCard`: the weekly family pulse — one score, the change against
 * last week, and seven bars. `delta` arrives pre-formatted from the server, so
 * the sign decides the colour and nothing here recomputes a percentage.
 */
@Component({
  selector: 'q-family-score-card',
  imports: [TranslatePipe, QPulse],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card">
      <div class="top">
        <div class="lines">
          <h3>{{ 'parent_home.family_score' | q }}</h3>
          <span class="q-hint">{{ 'parent_home.family_score_sub' | q }}</span>
        </div>
        <span class="delta" [class.delta--up]="isUp()">{{ delta() }}</span>
      </div>

      <div class="figure">
        <strong>{{ score() }}%</strong>
        <span>{{ 'parent_dashboard.follow_progress' | q }}</span>
      </div>

      <q-pulse [values]="pulse()" [label]="pulseCountLabel()" />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--q-space-2);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .delta {
        flex: none;
        padding: 4px 10px;
        border-radius: var(--q-radius-pill);
        background: color-mix(in srgb, var(--q-error) 12%, transparent);
        color: var(--q-error);
        font-size: var(--q-size-sm);
        font-weight: 900;
      }
      .delta--up {
        background: color-mix(in srgb, var(--q-success) 12%, transparent);
        color: var(--q-success);
      }
      .figure {
        display: flex;
        align-items: baseline;
        gap: var(--q-space-2);
        margin-block: var(--q-space-3) var(--q-space-4);
      }
      .figure strong {
        font-size: 34px;
        font-weight: 900;
        color: var(--q-primary);
        line-height: 1;
      }
      .figure span {
        color: var(--q-text-secondary);
        font-size: var(--q-size-sm);
        font-weight: 700;
      }
    `,
  ],
})
export class QFamilyScoreCard {
  private readonly i18n = inject(I18nService);

  readonly score = input(0);
  readonly delta = input('');
  readonly pulse = input<readonly number[]>([]);

  protected readonly isUp = computed(
    () => !this.delta().includes('−') && !this.delta().startsWith('-'),
  );
  protected readonly pulseCountLabel = computed(() =>
    this.i18n.t(LocaleKeys.parentHome.familyScoreSub),
  );
}
