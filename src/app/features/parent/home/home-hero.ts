import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QMeter } from '../../../ui/meter';

/**
 * `ParentHeroHeader`: the brand-gradient header of the parent home, with the
 * family score as the one number the tab opens on.
 */
@Component({
  selector: 'q-home-hero',
  imports: [TranslatePipe, QMeter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="q-hero">
      <div class="top">
        <div class="lines">
          <p class="q-hero__eyebrow">{{ LocaleKeys.parentHome.subtitle | q }}</p>
          <h1 class="q-hero__title">{{ LocaleKeys.parentHome.title | q }}</h1>
          <span class="count">
            {{ LocaleKeys.parentHome.childrenTracked | q: { count: childrenCount() } }}
          </span>
        </div>
        <span class="score" aria-hidden="true">{{ score() }}<small>%</small></span>
      </div>
      <q-meter class="q-meter--on-primary" [percent]="score()" />
      <p class="hint">{{ LocaleKeys.parentDashboard.familyHint | q }}</p>
    </header>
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
        gap: var(--q-space-3);
        margin-block-end: var(--q-space-4);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
      }
      .count {
        inline-size: fit-content;
        padding: 3px 10px;
        border-radius: var(--q-radius-pill);
        background: rgba(255, 255, 255, 0.18);
        font-size: var(--q-size-xs);
        font-weight: 800;
      }
      .score {
        font-size: 38px;
        font-weight: 900;
        line-height: 1;
        flex: none;
      }
      .score small {
        font-size: 18px;
        font-weight: 800;
      }
      .hint {
        margin-block-start: var(--q-space-3);
        font-size: var(--q-size-sm);
        opacity: 0.9;
        font-weight: 700;
      }
    `,
  ],
})
export class QHomeHero {
  protected readonly LocaleKeys = LocaleKeys;

  readonly score = input(0);
  readonly childrenCount = input(0);
}
