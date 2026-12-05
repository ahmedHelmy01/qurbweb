import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { SupportConfig, emailHref, phoneHref, whatsappHref } from './data/support.models';

interface Tile {
  readonly emoji: string;
  readonly label: LocaleKey;
  readonly href: string | null;
  /** What the tile says instead of a value when there is nothing to open. */
  readonly fallback: LocaleKey;
  readonly value: string;
}

/**
 * `ContactCard` × 3 (`help_support_screen.dart:96-160`). The app launches a URI
 * and toasts when there is nothing to launch; a browser does the same thing with
 * a plain anchor, so the tile is a link when the config carries a number and a
 * quiet card when it does not — never a dead button.
 */
@Component({
  selector: 'q-contact-card',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="tiles">
      @for (tile of tiles(); track tile.label) {
        <li class="tile" [class.tile--idle]="tile.href === null">
          @if (tile.href !== null) {
            <a [href]="tile.href" [attr.rel]="tile.href.startsWith('http') ? 'noopener' : null">
              <span class="emoji" aria-hidden="true">{{ tile.emoji }}</span>
              <span class="lines">
                <strong>{{ tile.label | q }}</strong>
                <span class="q-hint">{{ tile.value }}</span>
              </span>
            </a>
          } @else {
            <span class="lines">
              <strong>{{ tile.label | q }}</strong>
              <span class="q-hint">{{ tile.fallback | q }}</span>
            </span>
          }
        </li>
      }
    </ul>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .tiles {
        list-style: none;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: var(--q-space-2);
        margin: 0;
        padding: 0;
      }
      .tile a,
      .tile > .lines {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        block-size: 100%;
        padding: var(--q-space-3) var(--q-space-4);
        border-radius: var(--q-radius);
        border: 1.5px solid color-mix(in srgb, var(--q-primary) 18%, transparent);
        background: var(--q-surface);
        color: inherit;
        font: inherit;
        text-decoration: none;
      }
      .tile a:hover {
        border-color: var(--q-primary);
      }
      .tile--idle > .lines {
        opacity: 0.75;
      }
      .emoji {
        font-size: 22px;
        line-height: 1;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        font-size: var(--q-size-sm);
        font-weight: 900;
      }
    `,
  ],
})
export class QContactCard {
  readonly config = input.required<SupportConfig>();

  protected tiles = computed<Tile[]>(() => {
    const cfg = this.config();
    return [
      {
        emoji: '💬',
        label: LocaleKeys.parentSupport.whatsapp,
        href: whatsappHref(cfg.whatsapp),
        value: cfg.whatsapp,
        fallback: LocaleKeys.parentSupport.whatsappMissing,
      },
      {
        emoji: '📧',
        label: LocaleKeys.parentSupport.email,
        href: emailHref(cfg.email),
        value: cfg.email,
        fallback: LocaleKeys.parentSupport.emailMissing,
      },
      {
        emoji: '📞',
        label: LocaleKeys.parentSupport.callUs,
        href: phoneHref(cfg.phone),
        value: cfg.phone,
        fallback: LocaleKeys.parentSupport.callHours,
      },
    ];
  });
}
