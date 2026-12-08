import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { timeAgo } from '../../../core/i18n/time-ago';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QMeter } from '../../../ui/meter';
import { ParentChild } from '../data/parent.models';

/**
 * `ChildCard`: today's completion, points earned and the streak the server
 * counted. The percentages are the ones `GET /children` sent — the card never
 * derives a second number, so the hero and the cards cannot disagree.
 *
 * Zero is not printed as if it were a measurement: when the server sent no
 * activity for today the card says «لسه مفيش بيانات النهاردة» instead of a row
 * of zeros. That is the same rule as the Flutter `ChildSummaryCard`.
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
          @if (stageLabel()) {
            <span class="stage">{{ stageLabel() }}</span>
          }
        </div>
        @if (child().isOnline) {
          <span class="online">
            <span class="dot" aria-hidden="true"></span>
            {{ 'common.time_now' | q }}
          </span>
        }
      </div>

      <div class="progress">
        <div class="cap">
          <span>{{ LocaleKeys.parentHome.todayProgress | q }}</span>
          <strong>{{ LocaleKeys.parentReports.percent | q: { value: percent() } }}</strong>
        </div>
        <q-meter [percent]="percent()" />
      </div>

      @if (hasActivity()) {
        <div class="stats">
          @if (child().todayPoints > 0) {
            <span class="stat stat--points">
              {{ LocaleKeys.parentDashboard.pointsLabel | q: { points: child().todayPoints } }}
            </span>
          }
          @if (child().streakDays > 0) {
            <span class="stat stat--streak">
              {{ LocaleKeys.parentHifz.streak | q: { days: child().streakDays } }}
            </span>
          }
        </div>
      } @else {
        <p class="no-data">{{ LocaleKeys.parentHome.noTodayData | q }}</p>
      }

      <p class="seen">
        @if (child().lastSeenAt) {
          {{ LocaleKeys.parentDashboard.lastSeen | q: { time: lastSeen() } }}
        } @else {
          {{ LocaleKeys.parentHome.neverConnected | q }}
        }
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
        gap: 12px;
        margin-block-end: var(--q-space-3);
      }
      .avatar {
        display: grid;
        place-items: center;
        inline-size: 50px;
        block-size: 50px;
        border-radius: 50%;
        background: var(--q-primary-light);
        font-size: 25px;
        flex: none;
      }
      .who {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }
      .who strong {
        font-size: 18px;
        font-weight: 900;
        line-height: 1.3;
        color: var(--q-text);
      }
      .stage {
        font-size: 13px;
        font-weight: 600;
        color: var(--q-text-secondary);
      }
      .online {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex: none;
        padding: 4px 10px;
        border-radius: var(--q-radius-pill);
        background: color-mix(in srgb, var(--q-success) 12%, transparent);
        color: var(--q-success);
        font-size: 12px;
        font-weight: 800;
      }
      .dot {
        inline-size: 7px;
        block-size: 7px;
        border-radius: 50%;
        background: currentColor;
      }
      .progress {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .cap {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--q-space-2);
        font-size: 13px;
        font-weight: 700;
        color: var(--q-text-secondary);
      }
      .cap strong {
        font-size: 15px;
        font-weight: 900;
        color: var(--q-primary);
      }
      .stats {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-block-start: var(--q-space-3);
      }
      .stat {
        padding: 4px 10px;
        border-radius: var(--q-radius-pill);
        font-size: 12.5px;
        font-weight: 800;
      }
      .stat--points {
        background: color-mix(in srgb, var(--q-secondary) 16%, transparent);
        color: var(--q-accent);
      }
      .stat--streak {
        background: color-mix(in srgb, var(--q-error) 10%, transparent);
        color: var(--q-error);
      }
      .no-data {
        margin-block-start: var(--q-space-3);
        padding: 7px 11px;
        border-radius: var(--q-radius-sm);
        background: var(--q-field-fill);
        font-size: 12.5px;
        font-weight: 700;
        color: var(--q-text-secondary);
      }
      .seen {
        margin-block-start: 8px;
        font-size: 12.5px;
        font-weight: 600;
        color: var(--q-text-secondary);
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
  protected readonly hasActivity = computed(
    () => this.child().todayPoints > 0 || this.child().streakDays > 0,
  );

  /** `stage` arrives as `school`/`prep`/…; the label keys are the Flutter ones. */
  protected readonly stageLabel = computed(() => {
    const stage = this.child().stage.trim().toLowerCase();
    if (!stage) return '';
    const known: Record<string, LocaleKey> = {
      school: LocaleKeys.parentDashboard.stageSchool,
      prep: LocaleKeys.parentDashboard.stagePrep,
      kindergarten: LocaleKeys.parentDashboard.stageKindergarten,
      secondary: LocaleKeys.parentDashboard.stageSecondary,
    };
    return known[stage] ? this.i18n.t(known[stage]) : this.child().stage;
  });

  @Output() readonly selected = new EventEmitter<string>();
}
