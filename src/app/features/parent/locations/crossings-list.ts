import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { timeAgo } from '../../../core/i18n/time-ago';
import { QSectionTitle } from '../../../ui/section-title';
import { Crossing } from '../data/parent.models';

/**
 * Today's entry/exit crossings (`parent_location_screen.dart`'s «سجل الخروج
 * والدخول»). The list owns its own empty state so the screen only decides
 * whether the server has anything to show.
 */
@Component({
  selector: 'q-crossings-list',
  imports: [TranslatePipe, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-stack">
      <q-section-title [title]="LocaleKeys.parentLocation.crossingsTitle | q" />
      @if (rows().length === 0) {
        <div class="q-card q-empty">
          <span class="q-empty__emoji" aria-hidden="true">🚪</span>
          <span>{{ LocaleKeys.parentLocation.noCrossings | q }}</span>
        </div>
      }
      <ul class="log">
        @for (row of rows(); track $index) {
          <li class="q-card line">
            <span [class.entry]="isEntry(row)">
              {{ (isEntry(row) ? LocaleKeys.parentLocation.crossingEntry : LocaleKeys.parentLocation.crossingExit) | q }}
            </span>
            <strong>{{ row.placeName }}</strong>
            <span class="when">{{ when(row.time) }}</span>
          </li>
        }
      </ul>
    </section>
  `,
  styles: [
    `
      .log {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
      .line {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        padding-block: var(--q-space-3);
        font-size: var(--q-size-sm);
      }
      .line span:first-child {
        font-weight: 900;
        color: var(--q-info);
      }
      .line span.entry {
        color: var(--q-success);
      }
      .line strong {
        font-weight: 800;
      }
      .when {
        margin-inline-start: auto;
        color: var(--q-text-hint);
        font-size: var(--q-size-xs);
      }
    `,
  ],
})
export class QCrossingsList {
  protected readonly LocaleKeys = LocaleKeys;
  private readonly i18n = inject(I18nService);

  readonly rows = input<readonly Crossing[]>([]);

  /** The server sends `entry`/`exit`; anything else reads as an exit. */
  protected readonly isEntry = (row: Crossing): boolean => row.type === 'entry';

  protected when(iso: string | null): string {
    return timeAgo(iso, this.i18n);
  }
}
