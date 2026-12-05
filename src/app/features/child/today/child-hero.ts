import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/**
 * `ChildHeroHeader`: the teal gradient card of the child home — greeting,
 * streak pill, and the ring that shows how much of today is already done.
 */
@Component({
  selector: 'q-child-hero',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="q-hero">
      <div class="top">
        <span class="avatar" aria-hidden="true">{{ avatar() }}</span>
        <div class="lines">
          <h1 class="q-hero__title">{{ LocaleKeys.childApp.heroGreeting | q }}</h1>
          <p class="sub">{{ LocaleKeys.childApp.heroSubtitle | q }}</p>
        </div>
        <span class="streak">
          {{ LocaleKeys.childApp.heroStreak | q: { days: streak() } }}
        </span>
      </div>

      <div class="bottom">
        <div
          class="ring"
          role="progressbar"
          [attr.aria-valuenow]="percent()"
          aria-valuemin="0"
          aria-valuemax="100"
          [style.--q-ring]="percent() + '%'"
        >
          <span class="inner">
            <strong>{{ percent() }}%</strong>
            <small>{{ LocaleKeys.childApp.heroDoneLabel | q }}</small>
          </span>
        </div>
        <div class="lines">
          <strong>{{ LocaleKeys.childApp.heroTodayTitle | q }}</strong>
          <p class="sub">{{ subtitle() }}</p>
          @if (tier()) {
            <span class="streak">{{ tier() }}</span>
          }
        </div>
      </div>
    </header>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .top,
      .bottom {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
      }
      .top {
        margin-block-end: var(--q-space-4);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
        flex: 1;
      }
      .lines strong {
        font-size: var(--q-size-md);
        font-weight: 800;
      }
      .avatar {
        font-size: 42px;
        line-height: 1;
        flex: none;
      }
      .q-hero__title {
        font-size: var(--q-size-lg);
      }
      .sub {
        margin: 0;
        font-size: var(--q-size-sm);
        opacity: 0.9;
      }
      .streak {
        inline-size: fit-content;
        padding: 5px 12px;
        border-radius: var(--q-radius-pill);
        background: rgba(255, 255, 255, 0.22);
        font-size: var(--q-size-sm);
        font-weight: 800;
      }
      .ring {
        position: relative;
        flex: none;
        display: grid;
        place-items: center;
        inline-size: 64px;
        block-size: 64px;
        border-radius: 50%;
        background: conic-gradient(
          var(--q-text-on-primary) var(--q-ring),
          rgba(255, 255, 255, 0.25) var(--q-ring)
        );
        transition: background 420ms var(--q-transition);
      }
      .inner {
        display: grid;
        place-items: center;
        gap: 1px;
        inline-size: 48px;
        block-size: 48px;
        border-radius: 50%;
        background: color-mix(in srgb, var(--q-primary) 88%, #000);
      }
      .inner strong {
        font-size: var(--q-size-sm);
        font-weight: 900;
      }
      .inner small {
        font-size: 8px;
        opacity: 0.9;
      }
    `,
  ],
})
export class QChildHero {
  protected readonly LocaleKeys = LocaleKeys;

  /** 0..1 from the server's own `summary.completion_percent`. */
  readonly progress = input(0);
  readonly streak = input(0);
  readonly subtitle = input('');
  readonly avatar = input('🧒');
  readonly tier = input<string | null>(null);

  protected readonly percent = computed(() =>
    Math.round(Math.min(1, Math.max(0, this.progress())) * 100),
  );
}
