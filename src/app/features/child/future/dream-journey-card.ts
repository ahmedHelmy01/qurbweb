import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QMeter } from '../../../ui/meter';
import { ChildDream } from '../../shared/dream/dream.models';
import { DreamMilestone } from '../../shared/dream/journey-milestones';

/**
 * `dream_journey_card.dart`: the chosen dream and the four checkpoints under it.
 * The counts are the server's and the thresholds are the app's; a checkpoint whose
 * count the backend never reported prints "not counted" instead of a 0% bar, which
 * would read as progress the child has not made.
 */
@Component({
  selector: 'q-dream-journey-card',
  imports: [TranslatePipe, QMeter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-stack">
      <div class="q-hero">
        <div class="who">
          <span class="emoji">{{ dream().emoji || '🌟' }}</span>
          <div class="words">
            <h4>{{ journeyLine() }}</h4>
            @if (dream().description) {
              <p class="desc">{{ dream().description }}</p>
            }
          </div>
        </div>
        @if (milestones().length > 0) {
          <q-meter class="q-meter--on-primary" [percent]="overall()" />
          <p class="count">{{ doneLine() }}</p>
        }
      </div>

      <div class="q-card stops">
        @for (stop of milestones(); track stop.title) {
          <div class="stop">
            <span class="dot" [class.dot--done]="stop.done">{{
              stop.done ? '✓' : stop.emoji
            }}</span>
            <div class="body">
              <h5>{{ stop.title }}</h5>
              <p class="msg">{{ stop.message }}</p>
              @if (stop.known) {
                <q-meter [percent]="percent(stop)" [color]="stop.done ? 'var(--q-success)' : ''" />
              } @else {
                <p class="unknown">{{ LocaleKeys.childApp.dreamMilestoneUnknown | q }}</p>
              }
            </div>
          </div>
        }
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .who {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
      }
      .emoji {
        font-size: 30px;
        line-height: 1;
      }
      .words {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-1);
        min-width: 0;
      }
      .words h4 {
        margin: 0;
        font-size: var(--q-size-lg);
        font-weight: 900;
      }
      .desc {
        margin: 0;
        font-size: var(--q-size-xs);
        opacity: 0.9;
      }
      .count {
        margin: 0;
        font-size: var(--q-size-xs);
        font-weight: 700;
        opacity: 0.9;
      }
      .q-hero q-meter {
        margin-block: var(--q-space-3) var(--q-space-2);
      }
      .stops {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-4);
      }
      .stop {
        display: flex;
        gap: var(--q-space-3);
        align-items: flex-start;
      }
      .dot {
        display: grid;
        place-items: center;
        inline-size: 38px;
        block-size: 38px;
        border-radius: var(--q-radius-sm);
        background: color-mix(in srgb, var(--q-primary) 10%, transparent);
        font-size: var(--q-size-md);
        flex: none;
      }
      .dot--done {
        background: color-mix(in srgb, var(--q-success) 15%, transparent);
        color: var(--q-success);
        font-weight: 900;
      }
      .body {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
        min-width: 0;
        flex: 1;
      }
      .body h5 {
        margin: 0;
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
      }
      .msg {
        margin: 0;
        font-size: var(--q-size-xs);
        color: var(--q-text-secondary);
      }
      .unknown {
        margin: 0;
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-text-hint);
      }
    `,
  ],
})
export class QDreamJourneyCard {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly i18n = inject(I18nService);

  readonly dream = input.required<ChildDream>();
  readonly milestones = input.required<readonly DreamMilestone[]>();

  /** An unnamed dream from the server still gets the app's own word for it. */
  private readonly heading = computed(() => {
    const row = this.dream();
    return row.title === '' ? this.i18n.t(LocaleKeys.childApp.dreamDefaultTitle) : row.title;
  });

  protected readonly journeyLine = computed(() =>
    this.i18n.t(LocaleKeys.childApp.dreamJourneyTo, { title: this.heading() }),
  );

  protected readonly doneLine = computed(() =>
    this.i18n.t(LocaleKeys.childApp.dreamMilestonesDone, {
      done: String(this.doneCount()),
      total: String(this.milestones().length),
    }),
  );

  private readonly doneCount = computed(() => this.milestones().filter((stop) => stop.done).length);

  protected readonly overall = computed(() => {
    const total = this.milestones().length;
    return total === 0 ? 0 : Math.round((this.doneCount() / total) * 100);
  });

  /** The ratio the server's count implies, clamped the way the Flutter bar clamps it. */
  protected percent = (stop: DreamMilestone): number =>
    Math.min(100, Math.max(0, Math.round(stop.progress * 100)));
}
