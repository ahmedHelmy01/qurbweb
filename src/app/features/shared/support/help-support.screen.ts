import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QLoader } from '../../../ui/loader';
import { QBackBar } from '../../../ui/back-bar';
import { QPageHeader } from '../../../ui/page-header';
import { QSectionTitle } from '../../../ui/section-title';
import { SupportStore } from './data/support.store';
import { QContactCard } from './contact-card';
import { QFaqList } from './faq-list';
import { QSupportHint, QVersionCard } from './version-card';

/**
 * `help_support_screen.dart`, reached from settings: the contact tiles and the
 * question list the server actually answers — `app-config` (with `?platform=`),
 * `faqs` — plus the version footer and the response-time promise. The pull to
 * refresh the app offers is this screen's retry button.
 */
@Component({
  selector: 'q-help-support-screen',
  imports: [
    TranslatePipe,
    QBackBar,
    QButton,
    QContactCard,
    QErrorBox,
    QFaqList,
    QLoader,
    QPageHeader,
    QSectionTitle,
    QSupportHint,
    QVersionCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-back-bar backHref="/parent/settings" />

    <main class="q-page q-stack">
      <q-page-header [title]="LocaleKeys.parentSupport.title | q">
        <q-button
          variant="ghost"
          [block]="false"
          [loading]="store.loading()"
          (pressed)="store.load(true)"
        >
          {{ LocaleKeys.common.retry | q }}
        </q-button>
      </q-page-header>

      @if (store.loading() && !store.hasFaqs()) {
        <q-loader />
      } @else {
        @if (store.error(); as message) {
          <q-error-box [text]="message" />
        }
        <q-contact-card [config]="store.config()" />
        <q-section-title [title]="LocaleKeys.parentSupport.faqTitle | q" />
        <q-faq-list [items]="store.faqs()" />
        <q-version-card [version]="store.config().latestVersion" />
        <q-support-hint />
      }
    </main>
  `,
})
export default class HelpSupportScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly store = inject(SupportStore);

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }
}
