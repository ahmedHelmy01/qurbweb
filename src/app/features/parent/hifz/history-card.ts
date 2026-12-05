import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { formatPages } from '../../../core/i18n/format';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { timeAgo } from '../../../core/i18n/time-ago';
import { HistoryChip, HistoryRow, QHistoryCard } from '../../../ui/history-card';
import { HifzEntry, HifzHistory } from '../data/parent.models';

/**
 * `ServerHifzSection` mapped onto the shared card: the totals grid, the row list
 * and the empty state now live once in `ui/history-card.ts`, which is also what
 * the three child ledgers render. What stays here is only the hifz-specific
 * reading of the server payload — its own totals and the ayah range per row.
 */
@Component({
  selector: 'q-hifz-history',
  imports: [QHistoryCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<q-history-card [chips]="chips()" [rows]="rows()" [emptyKey]="emptyKey" />`,
})
export class QHifzHistoryCard {
  readonly history = input.required<HifzHistory>();

  protected readonly emptyKey = LocaleKeys.childShared.hifzEmptyHint;
  private readonly i18n = inject(I18nService);

  /** Today / month / streak — all read from the server's `totals`. */
  protected readonly chips = computed<HistoryChip[]>(() => {
    const h = this.history();
    return [
      { label: LocaleKeys.childApp.sportToday, value: formatPages(this.i18n, h.todayPages) },
      { label: LocaleKeys.childShared.month, value: formatPages(this.i18n, h.monthPages) },
      {
        label: LocaleKeys.childShared.streakLabel,
        value: this.i18n.t(LocaleKeys.childApp.streakDaysValue, { days: h.streak }),
      },
    ];
  });

  protected readonly rows = computed<HistoryRow[]>(() =>
    this.history()
      .entries.slice(0, 5)
      .map((entry) => ({
        id: entry.id,
        emoji: '📖',
        title: entry.surah === '' ? this.i18n.t(LocaleKeys.childApp.funHifzTitle) : entry.surah,
        meta: this.meta(entry),
        when: timeAgo(entry.createdAt, this.i18n),
      })),
  );

  /** `type • ayah range • pages`, exactly the tile's second line in Flutter. */
  private meta(entry: HifzEntry): string {
    const kind =
      entry.kind === 'review'
        ? this.i18n.t(LocaleKeys.childApp.hifzReview)
        : this.i18n.t(LocaleKeys.parentSessions.hifzTypeNew);
    return [kind, this.ayahs(entry), formatPages(this.i18n, entry.pages)]
      .filter((part): part is string => part !== null)
      .join(' • ');
  }

  private ayahs(entry: HifzEntry): string | null {
    const from = entry.fromAyah;
    const to = entry.toAyah;
    if (from !== null && to !== null) {
      return this.i18n.t(LocaleKeys.parentSessions.ayahRange, { from, to });
    }
    const single = from ?? to;
    if (single === null) return null;
    return this.i18n.t(LocaleKeys.parentSessions.ayahSingle, { ayah: single });
  }
}
