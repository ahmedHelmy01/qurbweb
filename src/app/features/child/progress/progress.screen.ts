import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { I18nService } from '../../../core/i18n/i18n.service';
import { QLedgerCard } from '../../../ui/ledger-card';
import { QLedgerLog } from '../../../ui/ledger-log';
import { QPageHeader } from '../../../ui/page-header';
import { ProgressKind } from '../data/child-progress.parsers';
import { ProgressStore } from '../data/progress.store';

/** The route's `data.kind` — anything unknown lands on the hifz ledger. */
const KINDS: Record<string, ProgressKind> = { hifz: 'hifz', study: 'study', sport: 'sport' };

/**
 * `child_hifz_screen.dart` / `child_study_screen.dart` / `child_sport_screen.dart`
 * as one screen over one route pattern. The totals card and the log sheet are the
 * shared ledger components — the parent logs the same ledgers on the child's behalf
 * with them — so this screen only decides which ledger is on screen.
 */
@Component({
  selector: 'q-progress-screen',
  imports: [QLedgerCard, QLedgerLog, QPageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-page-header [title]="title()" />

    <div class="q-stack q-page">
      <q-ledger-log [port]="store" />
      <q-ledger-card [port]="store" />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export default class ProgressScreen implements OnInit {
  protected readonly store = inject(ProgressStore);
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);

  protected readonly title = computed(() => this.i18n.t(this.store.copy().title));

  async ngOnInit(): Promise<void> {
    const asked = this.route.snapshot.data['kind'];
    await this.store.load(KINDS[typeof asked === 'string' ? asked : ''] ?? 'hifz');
  }
}
