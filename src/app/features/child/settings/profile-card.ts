import { ChangeDetectionStrategy, Component, EventEmitter, Output, input } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';

/**
 * `ChildProfileCard`: the gradient hero of the child settings page. The server
 * profile is the only source, so a name it did not send renders as a dash and a
 * missing age renders no pill at all.
 */
@Component({
  selector: 'q-child-profile-card',
  imports: [TranslatePipe, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="q-hero card" (click)="opened.emit()">
      <span class="avatar" aria-hidden="true">{{ avatar() }}</span>
      <span class="lines">
        <strong>{{ name() || '—' }}</strong>
        <span class="pills">
          @if (age()) {
            <span class="pill">{{ age() }}</span>
          }
          <span class="pill">
            {{ LocaleKeys.childApp.heroStreak | q: { days: streak() } }}
          </span>
        </span>
      </span>
      <q-icon class="arrow" name="chevron-right" [size]="22" [flipInRtl]="true" />
    </button>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .card {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        inline-size: 100%;
        padding: var(--q-space-5);
        border: none;
        font: inherit;
        color: var(--q-text-on-primary);
        text-align: start;
        cursor: pointer;
      }
      .avatar {
        flex: none;
        display: grid;
        place-items: center;
        inline-size: 54px;
        block-size: 54px;
        border-radius: var(--q-radius);
        background: rgba(255, 255, 255, 0.22);
        font-size: 30px;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 6px;
        flex: 1;
        min-width: 0;
      }
      .lines strong {
        font-size: var(--q-size-lg);
        font-weight: 900;
      }
      .pills {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .pill {
        padding: 3px 10px;
        border-radius: var(--q-radius-pill);
        background: rgba(255, 255, 255, 0.22);
        font-size: var(--q-size-xs);
        font-weight: 700;
      }
      .arrow {
        flex: none;
        opacity: 0.7;
      }
    `,
  ],
})
export class QChildProfileCard {
  protected readonly LocaleKeys = LocaleKeys;

  readonly name = input('');
  /** The server's own age label, or the years the screen formatted — null hides it. */
  readonly age = input<string | null>(null);
  readonly streak = input(0);
  readonly avatar = input('🧒');

  @Output() readonly opened = new EventEmitter<void>();
}
