import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { QIcon } from './icon';

/**
 * Shared header for every credential screen (`LoginHeader`, `RegisterHeader`,
 * `ChildLoginHero`): optional back button, the 84px gradient avatar, title and
 * subtitle.
 */
@Component({
  selector: 'q-auth-hero',
  imports: [QIcon, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (backHref()) {
      <a class="back" [routerLink]="backHref()" [attr.aria-label]="'common.back' | q">
        <q-icon name="arrow-back" [size]="20" [flipInRtl]="true" />
      </a>
    }
    <div class="avatar" aria-hidden="true">{{ emoji() }}</div>
    <h1 class="title">{{ title() }}</h1>
    <p class="subtitle">{{ subtitle() }}</p>
  `,
  styles: [
    `
      :host {
        display: block;
        text-align: center;
      }
      .back {
        display: inline-grid;
        place-items: center;
        width: 40px;
        height: 40px;
        margin-block-end: 12px;
        border-radius: 50%;
        background: var(--q-surface);
        color: var(--q-text);
        box-shadow: var(--q-shadow-card);
      }
      .avatar {
        display: grid;
        place-items: center;
        inline-size: 84px;
        block-size: 84px;
        margin: 28px auto 18px;
        border-radius: 50%;
        background-image: var(--q-gradient-brand);
        box-shadow: 0 8px 22px color-mix(in srgb, var(--q-primary) 35%, transparent);
        font-size: 38px;
        line-height: 1;
      }
      .title {
        font-size: 24px;
        font-weight: 900;
        color: var(--q-text);
      }
      .subtitle {
        margin-top: 6px;
        margin-block-end: 28px;
        font-size: var(--q-size-sm);
        color: var(--q-text-secondary);
      }
    `,
  ],
})
export class QAuthHero {
  readonly emoji = input.required<string>();
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
  readonly backHref = input<string>();
}
