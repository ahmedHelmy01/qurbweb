import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { resolveMessage } from '../../../core/network/error-mapper';
import { QChildTabs } from '../../../ui/child-tabs';
import { QErrorBox } from '../../../ui/error-box';
import { ActiveChildStore } from '../data/active-child.store';
import { HifzHistory } from '../data/parent.models';
import { ParentRepository } from '../data/parent.repository';
import { QHifzHeader } from './hifz-header';
import { QHifzHistoryCard } from './history-card';

/**
 * `parent_hifz_screen.dart`: the picked child's wird straight from
 * `children/{id}/memorization/logs`. Every figure on the card is the server's
 * `totals` — nothing is re-summed here. Memorization is logged by the child
 * from its own app; the parent reads the history only.
 */
@Component({
  selector: 'q-hifz-screen',
  imports: [TranslatePipe, QChildTabs, QErrorBox, QHifzHeader, QHifzHistoryCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      <q-hifz-header />

      <q-child-tabs
        [children]="childList()"
        [activeId]="activeChildId()"
        (selected)="select($event)"
      />

      @if (error(); as message) {
        <q-error-box [text]="message" />
      }

      @if (!activeChildId()) {
        <p class="q-muted">{{ LocaleKeys.childShared.selectChildForHifz | q }}</p>
      } @else if (history(); as data) {
        @if (data.entries.length === 0) {
          <div class="q-card q-empty">
            <span class="q-empty__emoji" aria-hidden="true">📖</span>
            <span>{{ LocaleKeys.parentHifz.noWirdYet | q }}</span>
          </div>
        } @else {
          <q-hifz-history [history]="data" />
        }
      }
    </main>
  `,
})
export default class HifzScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly store = inject(ActiveChildStore);
  private readonly repository = inject(ParentRepository);
  private readonly i18n = inject(I18nService);

  protected readonly childList = this.store.children;
  protected readonly activeChildId = this.store.activeId;
  protected readonly history = signal<HifzHistory | null>(null);
  protected readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.store.load();
    await this.reload();
  }

  async select(id: string): Promise<void> {
    this.store.select(id);
    await this.reload();
  }

  private async reload(): Promise<void> {
    const id = this.activeChildId();
    if (!id) return;
    const result = await this.repository.hifzHistory(id);
    if (result.ok) {
      this.history.set(result.data);
      this.error.set(null);
    } else {
      this.error.set(resolveMessage(result.error.message, this.i18n));
      this.history.set(null);
    }
  }
}
