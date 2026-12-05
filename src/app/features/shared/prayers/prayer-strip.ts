import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  inject,
  input,
} from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';
import { PrayerRow } from '../../parent/data/parent.models';
import { PrayerTimes } from '../../shared/support/data/support.models';

/**
 * `05:12` → `٥:١٢ ص` / `5:12 AM` in whichever language the app is wearing, so the
 * clock reads like the rest of the page instead of forcing 24-hour digits.
 * A value the server did not answer as a time prints nothing.
 */
export function formatPrayerClock(raw: string | null, lang: 'ar' | 'en'): string | null {
  if (!raw) return null;
  const [hours, minutes] = raw.split(':');
  const at = new Date();
  at.setHours(Number(hours), Number(minutes), 0, 0);
  if (Number.isNaN(at.getTime())) return null;
  return new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit' }).format(at);
}

/**
 * The five prayer chips. Both flavors use them — the child logs its own prayers,
 * the parent reads them — so they live once in `features/shared`.
 * Labels, emoji and done state all come from the checklist payload; the clock under
 * each label comes from `prayer-times`, and a chip whose time the server skipped shows none.
 */
@Component({
  selector: 'q-prayer-strip',
  imports: [TranslatePipe, QIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="strip">
      @for (prayer of prayers(); track prayer.key) {
        <li>
          <button
            type="button"
            class="chip"
            [class.chip--done]="prayer.done"
            [class.chip--static]="readOnly()"
            [disabled]="busyKey() === prayer.key"
            (click)="log(prayer.key)"
          >
            <span class="emoji" aria-hidden="true">{{ prayer.emoji }}</span>
            <span class="label">{{ prayer.label }}</span>
            @if (timeFor(prayer.key); as time) {
              <span class="clock">{{ time }}</span>
            }
            @if (prayer.done) {
              <q-icon name="check-circle" [size]="16" />
            }
            @if (!prayer.done && !readOnly()) {
              <span class="verb">{{ LocaleKeys.parentChecklist.registered | q }}</span>
            }
          </button>
        </li>
      }
    </ul>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .strip {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(112px, 1fr));
        gap: var(--q-space-2);
      }
      .chip {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        inline-size: 100%;
        padding: var(--q-space-3) 6px;
        border-radius: var(--q-radius);
        border: 1.5px solid var(--q-border);
        background: var(--q-surface);
        color: var(--q-text);
        font: inherit;
        cursor: pointer;
        transition:
          background-color var(--q-transition),
          border-color var(--q-transition);
      }
      .chip:hover:not(:disabled) {
        border-color: var(--q-primary);
      }
      .chip--done {
        background: color-mix(in srgb, var(--q-success) 10%, var(--q-surface));
        border-color: color-mix(in srgb, var(--q-success) 35%, transparent);
        color: var(--q-success);
      }
      .chip:disabled {
        cursor: default;
        opacity: 0.75;
      }
      .chip--static {
        cursor: default;
      }
      .chip--static:hover {
        border-color: var(--q-border);
      }
      .emoji {
        font-size: 20px;
        line-height: 1;
      }
      .label {
        font-size: var(--q-size-sm);
        font-weight: 800;
      }
      .clock {
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-text-secondary);
        font-variant-numeric: tabular-nums;
      }
      .chip--done .clock {
        color: inherit;
      }
      .verb {
        font-size: var(--q-size-xs);
        color: var(--q-text-hint);
        font-weight: 700;
      }
      .chip--done .verb {
        display: none;
      }
    `,
  ],
})
export class QPrayerStrip {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly i18n = inject(I18nService);

  readonly prayers = input<readonly PrayerRow[]>([]);
  readonly busyKey = input<string | null>(null);
  readonly times = input<PrayerTimes | null>(null);
  /** Read-only strip: the parent sees the child's prayers, the child logs them. */
  readonly readOnly = input(false);

  @Output() readonly logged = new EventEmitter<string>();

  protected log(key: string): void {
    if (!this.readOnly()) this.logged.emit(key);
  }

  /** The chip only wears a clock when the day's payload has one for that key. */
  protected timeFor(key: string): string | null {
    const raw = this.times()?.[key as keyof PrayerTimes] ?? null;
    return formatPrayerClock(raw, this.i18n.lang());
  }
}
