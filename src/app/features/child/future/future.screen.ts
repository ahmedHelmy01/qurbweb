import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { QErrorBox } from '../../../ui/error-box';
import { QBackBar } from '../../../ui/back-bar';
import { QPageHeader } from '../../../ui/page-header';
import { ChildDream } from '../../shared/dream/dream.models';
import { DreamStore } from '../data/dream.store';
import { QDreamJourneyCard } from './dream-journey-card';
import { CustomDreamDraft, QDreamPickerGrid } from './dream-picker-grid';

/**
 * `child_future_screen.dart`, reached from the child's settings the same way the
 * app reaches it. The screen has one state and one verb: until the server names a
 * dream the child picks from the shelf, and after that the journey is drawn from
 * counts that other endpoints already report. There is no "change dream" button
 * because there is no endpoint that clears one — the app hides it too.
 */
@Component({
  selector: 'q-child-future',
  imports: [QBackBar, QErrorBox, QPageHeader, QDreamJourneyCard, QDreamPickerGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-back-bar backHref="/child/settings" />

    <main class="q-page q-stack">
      <q-page-header [title]="title()" />

      @if (store.error(); as message) {
        <q-error-box [text]="message" />
      }
      @if (store.notice(); as note) {
        <p class="q-banner q-banner--success" role="status">{{ note }}</p>
      }

      @if (store.loading() && shelf().length === 0) {
        <div class="q-skeleton skeleton"></div>
      } @else if (dream(); as chosen) {
        <q-dream-journey-card [dream]="chosen" [milestones]="store.milestones()" />
      } @else {
        <q-dream-picker-grid
          [dreams]="shelf()"
          [busy]="store.busy()"
          (picked)="pick($event)"
          (customAdded)="addCustom($event)"
        />
      }
    </main>
  `,
  styles: [
    `
      .skeleton {
        block-size: 150px;
        border-radius: var(--q-radius);
      }
    `,
  ],
})
export default class FutureScreen implements OnInit {
  protected readonly store = inject(DreamStore);

  private readonly i18n = inject(I18nService);

  protected readonly title = computed(() => this.i18n.t(LocaleKeys.childApp.futureTitle));

  protected readonly dream = computed(() => this.store.active());
  protected readonly shelf = computed(() => this.store.templates());

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected async pick(dream: ChildDream): Promise<void> {
    await this.store.select(dream);
  }

  protected async addCustom(draft: CustomDreamDraft): Promise<void> {
    await this.store.selectCustom(draft.title, draft.icon);
  }
}
