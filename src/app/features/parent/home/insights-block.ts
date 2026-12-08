import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';
import { QSectionTitle } from '../../../ui/section-title';
import { Insight } from '../data/parent.models';

/**
 * The `InsightsSection` + `PredictionStrip` pair from the Flutter home: the
 * server's suggested actions, each with «طبّق» and a dismiss, then the
 * prediction line under the last one.
 */
@Component({
  selector: 'q-insights',
  imports: [TranslatePipe, QIcon, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-section-title [title]="LocaleKeys.parentHome.aiSection | q" [sub]="LocaleKeys.parentHome.aiHint | q" emoji="🤖" />

    @if (items().length === 0) {
      <div class="q-card empty">
        <q-icon name="star" [size]="20" />
        <span>{{ 'parent_dashboard.insights_empty' | q }}</span>
      </div>
    }
    @for (insight of items(); track insight.id) {
      <article class="q-card note">
        <div class="lines">
          <h4>{{ insight.title }}</h4>
          <p class="q-muted">{{ insight.description }}</p>
        </div>
        <div class="acts">
          <button
            type="button"
            class="apply"
            [disabled]="busyId() === insight.id"
            (click)="applied.emit(insight.id)"
          >
            {{ insight.actionLabel || (LocaleKeys.parentDashboard.apply | q) }}
          </button>
          <button
            type="button"
            class="dismiss"
            [attr.aria-label]="'common.cancel' | q"
            [disabled]="busyId() === insight.id"
            (click)="dismissed.emit(insight.id)"
          >
            <q-icon name="close" [size]="18" />
          </button>
        </div>
      </article>
    }

    @if (prediction()) {
      <div class="q-banner q-banner--info strip">
        <q-icon name="star" [size]="18" />
        <span>{{ prediction() }}</span>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .empty {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        color: var(--q-text-secondary);
        font-size: var(--q-size-sm);
        font-weight: 700;
      }
      .note {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--q-space-3);
        border-inline-start: 4px solid var(--q-secondary);
      }
      .lines {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      h4 {
        margin: 0;
        font-size: 16px;
        font-weight: 900;
        line-height: 1.35;
      }
      p {
        font-size: 13.5px;
        line-height: 1.55;
      }
      .acts {
        display: flex;
        align-items: center;
        gap: var(--q-space-1);
        flex: none;
      }
      .apply {
        border: none;
        border-radius: var(--q-radius-pill);
        background: var(--q-primary-light);
        color: var(--q-primary-dark);
        font: inherit;
        font-size: var(--q-size-sm);
        font-weight: 900;
        padding: 7px 14px;
        cursor: pointer;
        transition: filter var(--q-transition);
      }
      .apply:hover:not(:disabled) {
        filter: brightness(0.96);
      }
      .apply:disabled,
      .dismiss:disabled {
        opacity: 0.55;
        cursor: progress;
      }
      .dismiss {
        display: grid;
        place-items: center;
        inline-size: 30px;
        block-size: 30px;
        border: none;
        border-radius: 50%;
        background: transparent;
        color: var(--q-text-hint);
        cursor: pointer;
      }
      .dismiss:hover:not(:disabled) {
        background: var(--q-field-fill);
      }
      .strip {
        font-size: var(--q-size-sm);
      }
    `,
  ],
})
export class QInsights {
  protected readonly LocaleKeys = LocaleKeys;

  readonly items = input<readonly Insight[]>([]);
  readonly prediction = input<string | null>(null);
  readonly busyId = input<string | null>(null);

  @Output() readonly applied = new EventEmitter<string>();
  @Output() readonly dismissed = new EventEmitter<string>();
}
