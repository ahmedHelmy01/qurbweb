import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { timeAgo } from '../../../core/i18n/time-ago';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QMeter } from '../../../ui/meter';
import { ParentChild } from '../data/parent.models';

/**
 * `ChildCard`: today's completion, points earned and the streak the server
 * counted. The percentages are the ones `GET /children` sent — the card never
 * derives a second number, so the hero and the cards cannot disagree.
 */
@Component({
  selector: 'q-child-card',
  imports: [TranslatePipe, QMeter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="q-card q-card--tap" (click)="selected.emit(child().id)">
      <div class="head">
        <span class="avatar" aria-hidden="true">{{ child().avatarEmoji }}</span>
        <div class="who">
          <strong>{{ child().name }}</strong>
          @if (child().stage) {
            <span class="q-hint">{{ child().stage }}</span>
          }
        </div>
        @if (child().isOnline) {
          <span class="dot" aria-hidden="true"></span>
        }
      </div>

      <q-meter [percent]="percent()" />

      <div class="foot">
        <span class="pct">{{ LocaleKeys.parentReports.percent | q: { value: percent() } }}</span>
        <span>{{ LocaleKeys.parentDashboard.pointsLabel | q: { points: child().todayPoints } }}</span>
        @if (child().streakDays > 0) {
          <span class="streak">
            {{ LocaleKeys.parentHifz.streak | q: { days: child().streakDays } }}
          </span>
        }
      </div>

      <p class="q-muted seen">
        {{ LocaleKeys.parentDashboard.lastSeen | q: { time: lastSeen() } }}
      </p>
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .head {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        margin-block-end: var(--q-space-3);
      }
      .avatar {
        display: grid;
        place-items: center;
        inline-size: 42px;
        block-size: 42px;
        border-radius: 50%;
        background: var(--q-primary-light);
        font-size: 21px;
        flex: none;
      }
      .who {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }
      .who strong {
        font-size: var(--q-size-md);
        font-weight: 900;
      }
      .dot {
        margin-inline-start: auto;
        inline-size: 10px;
        block-size: 10px;
        border-radius: 50%;
        background: var(--q-success);
        box-shadow: 0 0 0 4px color-mix(in srgb, var(--q-success) 18%, transparent);
        flex: none;
      }
      .foot {
        display: flex;
        flex-wrap: wrap;
        gap: var(--q-space-2);
        margin-block-start: var(--q-space-2);
        font-size: var(--q-size-sm);
        color: var(--q-text-secondary);
        font-weight: 700;
      }
      .pct {
        color: var(--q-primary);
        font-weight: 900;
      }
      .streak {
        color: var(--q-accent);
      }
      .seen {
        margin-block-start: 6px;
        font-size: var(--q-size-xs);
      }
    `,
  ],
})
export class QChildCard {
  private readonly i18n = inject(I18nService);

  readonly child = input.required<ParentChild>();
  protected readonly LocaleKeys = LocaleKeys;

  protected readonly percent = computed(() => Math.round(this.child().completion * 100));
  protected readonly lastSeen = computed(() => timeAgo(this.child().lastSeenAt, this.i18n));

  @Output() readonly selected = new EventEmitter<string>();
}
