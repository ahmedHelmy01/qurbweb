import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { QButton } from '../../../ui/button';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

@Component({
  selector: 'q-not-found-screen',
  imports: [RouterLink, QButton, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-center-page">
      <div class="box">
        <span class="code" aria-hidden="true">🧭</span>
        <h1>{{ 'common.not_found_requested' | q }}</h1>
        <a routerLink="/"><q-button>{{ 'common.back' | q }}</q-button></a>
      </div>
    </main>
  `,
  styles: [
    `
      .box {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
        text-align: center;
      }
      .code {
        font-size: 46px;
      }
      h1 {
        font-size: var(--q-size-lg);
        font-weight: 800;
      }
    `,
  ],
})
export default class NotFoundScreen {}
