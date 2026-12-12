import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { QField } from '../../../ui/field';
import { ChildDream } from '../../shared/dream/dream.models';

export interface CustomDreamDraft {
  readonly title: string;
  readonly icon: string;
}

const CUSTOM_ICONS = ['🌟', '🚀', '🩺', '🛠️', '📚', '⚽', '🎨', '💻'] as const;

/**
 * `child_future_picker_section.dart`: the shelf the server filled, plus the
 * "add my own dream" card backed by `POST /child/dream {custom_title, custom_icon}`.
 */
@Component({
  selector: 'q-dream-picker-grid',
  imports: [FormsModule, QButton, QField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-stack">
      <div class="q-hero intro">
        <span class="rocket">🚀</span>
        <h4 class="q-hero__title">{{ LocaleKeys.childApp.dreamPickTitle | q }}</h4>
        <p class="sub">{{ LocaleKeys.childApp.dreamPickSubtitle | q }}</p>
      </div>

      <div class="grid">
        @for (dream of dreams(); track dream.id || $index) {
          <button
            type="button"
            class="card"
            [disabled]="busy()"
            (click)="pick(dream)"
            [attr.aria-label]="title(dream)"
          >
            <span class="emoji">{{ dream.emoji || '🌟' }}</span>
            <span class="name">{{ title(dream) }}</span>
            @if (dream.description) {
              <span class="desc">{{ dream.description }}</span>
            }
          </button>
        }

        <button
          type="button"
          class="card card--add"
          [disabled]="busy()"
          (click)="openCustom()"
        >
          <span class="emoji">✨</span>
          <span class="name">{{ LocaleKeys.childApp.dreamAddTitle | q }}</span>
          <span class="desc">{{ LocaleKeys.childApp.dreamAddSubtitle | q }}</span>
        </button>
      </div>

      @if (adding()) {
        <form class="q-card custom-form" (ngSubmit)="submitCustom()">
          <div class="icons">
            @for (ico of icons; track ico) {
              <button
                type="button"
                class="ico-btn"
                [class.ico-btn--on]="customIcon() === ico"
                (click)="customIcon.set(ico)"
              >
                {{ ico }}
              </button>
            }
          </div>
          <q-field
            [placeholder]="LocaleKeys.childApp.dreamAddTitle | q"
            [(ngModel)]="customTitle"
            name="customTitle"
            (enterPressed)="submitCustom()"
          />
          <div class="foot">
            <q-button variant="ghost" [block]="false" (pressed)="adding.set(false)">
              {{ LocaleKeys.common.cancel | q }}
            </q-button>
            <q-button variant="gradient" type="submit" [block]="false" [loading]="busy()">
              {{ LocaleKeys.common.add | q }}
            </q-button>
          </div>
        </form>
      }
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .intro {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
      .rocket {
        font-size: var(--q-size-2xl);
        line-height: 1;
      }
      .intro h4 {
        margin: 0;
        font-size: var(--q-size-lg);
      }
      .sub {
        margin: 0;
        font-size: var(--q-size-xs);
        line-height: 1.5;
        opacity: 0.9;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: var(--q-space-3);
      }
      .card {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--q-space-2);
        padding: var(--q-space-4);
        border-radius: var(--q-radius);
        border: 1px solid color-mix(in srgb, var(--q-primary) 15%, transparent);
        background: var(--q-surface);
        cursor: pointer;
        text-align: center;
        transition:
          transform var(--q-transition),
          box-shadow var(--q-transition);
      }
      .card:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: var(--q-shadow-card);
      }
      .card:disabled {
        opacity: 0.6;
        cursor: progress;
      }
      .emoji {
        display: grid;
        place-items: center;
        inline-size: 48px;
        block-size: 48px;
        border-radius: var(--q-radius-sm);
        background: var(--q-gradient-brand);
        font-size: var(--q-size-xl);
      }
      .name {
        font-size: var(--q-size-sm);
        font-weight: 900;
        color: var(--q-text);
      }
      .desc {
        font-size: var(--q-size-xs);
        line-height: 1.4;
        color: var(--q-text-secondary);
      }
      .card--add {
        border-style: dashed;
      }
      .custom-form {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .icons {
        display: flex;
        flex-wrap: wrap;
        gap: var(--q-space-2);
      }
      .ico-btn {
        inline-size: 38px;
        block-size: 38px;
        border-radius: var(--q-radius-sm);
        border: 1px solid var(--q-border);
        background: var(--q-surface);
        font-size: var(--q-size-lg);
        cursor: pointer;
      }
      .ico-btn--on {
        border-color: var(--q-primary);
        background: var(--q-primary-light);
      }
      .foot {
        display: flex;
        justify-content: flex-end;
        gap: var(--q-space-2);
      }
    `,
  ],
})
export class QDreamPickerGrid {
  protected readonly LocaleKeys = LocaleKeys;
  protected readonly icons = CUSTOM_ICONS;

  private readonly i18n = inject(I18nService);

  readonly dreams = input.required<readonly ChildDream[]>();
  readonly busy = input(false);

  @Output() readonly picked = new EventEmitter<ChildDream>();
  @Output() readonly customAdded = new EventEmitter<CustomDreamDraft>();

  protected readonly adding = signal(false);
  protected readonly customIcon = signal<string>('🌟');
  protected customTitle = '';

  /** A template with no title still reads as the app's own "حلم". */
  protected title(dream: ChildDream): string {
    return dream.title === '' ? this.i18n.t(LocaleKeys.childApp.dreamDefaultTitle) : dream.title;
  }

  protected pick(dream: ChildDream): void {
    this.picked.emit(dream);
  }

  protected openCustom(): void {
    this.adding.update((v) => !v);
  }

  protected submitCustom(): void {
    const trimmed = this.customTitle.trim();
    if (trimmed === '') return;
    this.customAdded.emit({ title: trimmed, icon: this.customIcon() });
    this.customTitle = '';
    this.adding.set(false);
  }
}
