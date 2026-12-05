import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QBackBar } from '../../../ui/back-bar';
import { QPageHeader } from '../../../ui/page-header';
import { FamilyStore } from './data/family.store';
import { QCoParentCard } from './co-parent-card';
import { QMembersCard } from './members-card';
import { QTimezoneCard } from './timezone-card';

/**
 * The family-wide page: `family/timezone` (GET+PUT), `family/co-parent-invite`
 * (GET+POST+DELETE) and `family/members` (GET with `family/members/{id}`
 * DELETE). All three paths are declared in `parent_endpoints.dart` and no
 * screen in either client consumed them, so this is where they land.
 */
@Component({
  selector: 'q-family-screen',
  imports: [
    TranslatePipe,
    QBackBar,
    QPageHeader,
    QButton,
    QErrorBox,
    QTimezoneCard,
    QCoParentCard,
    QMembersCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-back-bar backHref="/parent/settings" />

    <main class="q-page q-stack">
      <header class="head">
        <q-page-header [title]="LocaleKeys.parentFamily.title | q" />
        <q-button variant="ghost" [block]="false" [loading]="store.loading()" (pressed)="refresh()">
          {{ LocaleKeys.common.retry | q }}
        </q-button>
      </header>
      <p class="q-muted subtitle">{{ LocaleKeys.parentFamily.subtitle | q }}</p>

      <q-timezone-card />
      <q-co-parent-card />
      <q-members-card />

      @if (store.error(); as message) {
        <q-error-box [text]="message" />
      }
    </main>
  `,
  styles: [
    `
      .head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--q-space-3);
      }
      .subtitle {
        margin-block-start: -8px;
      }
    `,
  ],
})
export default class FamilyScreen {
  protected readonly LocaleKeys = LocaleKeys;

  protected readonly store = inject(FamilyStore);

  protected refresh(): Promise<void> {
    return this.store.refresh();
  }
}
