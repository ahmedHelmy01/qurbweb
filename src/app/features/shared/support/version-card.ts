import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';

/**
 * `version_card.dart`: the footer of the help screen. It prints the server's
 * `latest_version` when `app-config` carried one and the app's own default when
 * it did not — the same two strings, no invented version number.
 */
@Component({
  selector: 'q-version-card',
  imports: [TranslatePipe, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="q-card tile">
      <span class="badge" aria-hidden="true"><q-icon name="computer" [size]="21" /></span>
      <span class="lines">
        <strong>{{ label() }}</strong>
        <span class="q-hint">{{ LocaleKeys.parentSupport.weeklyUpdates | q }}</span>
      </span>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .tile {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        padding: var(--q-space-4);
      }
      .badge {
        display: grid;
        place-items: center;
        inline-size: 42px;
        block-size: 42px;
        border-radius: var(--q-radius);
        background: color-mix(in srgb, var(--q-primary) 10%, transparent);
        color: var(--q-primary);
        flex: none;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        font-size: var(--q-size-sm);
        font-weight: 700;
        color: var(--q-text);
      }
    `,
  ],
})
export class QVersionCard {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly i18n = inject(I18nService);

  readonly version = input<string | null>(null);

  protected label = computed(() =>
    this.version()
      ? this.i18n.t(LocaleKeys.parentSupport.appVersion, { version: this.version() ?? '' })
      : this.i18n.t(LocaleKeys.parentSupport.appVersionDefault),
  );
}

/** `SupportHint`: the one promise the screen makes about response time. */
@Component({
  selector: 'q-support-hint',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="hint">{{ LocaleKeys.parentSupport.hint | q }}</p>`,
  styles: [
    `
      :host {
        display: block;
      }
      .hint {
        margin: 0;
        padding: var(--q-space-4);
        border-radius: var(--q-radius);
        background: color-mix(in srgb, #2e7dd1 8%, transparent);
        color: #2e7dd1;
        font-size: var(--q-size-sm);
        font-weight: 600;
        line-height: 1.6;
        text-align: center;
      }
    `,
  ],
})
export class QSupportHint {
  protected readonly LocaleKeys = LocaleKeys;
}
