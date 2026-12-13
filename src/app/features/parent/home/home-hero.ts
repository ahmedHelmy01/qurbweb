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
      .q-hero {
        block-size: 100%;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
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
        gap: 5px;
        min-width: 0;
      }
      .count {
        inline-size: fit-content;
        padding: 4px 11px;
        border-radius: var(--q-radius-pill);
        background: rgba(255, 255, 255, 0.2);
        font-size: 12.5px;
        font-weight: 800;
        letter-spacing: 0.1px;
      }
      .score {
        font-size: 44px;
        font-weight: 900;
        line-height: 1;
        flex: none;
      }
      .score small {
        font-size: 20px;
        font-weight: 800;
      }
      .hint {
        margin-block-start: var(--q-space-3);
        font-size: 13.5px;
        opacity: 0.95;
        font-weight: 700;
      }
      .q-hero__eyebrow {
        font-size: 14px;
        font-weight: 800;
        opacity: 0.95;
      }
      .q-hero__title {
        font-size: 26px;
        font-weight: 900;
        line-height: 1.3;
        letter-spacing: -0.3px;
      }
    `,
  ],
})
export class QHomeHero {
  protected readonly LocaleKeys = LocaleKeys;

  readonly score = input(0);
  readonly childrenCount = input(0);
}
