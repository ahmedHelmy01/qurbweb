import { ChangeDetectionStrategy, Component, EventEmitter, Output, inject, input } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { timeAgo } from '../../../core/i18n/time-ago';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QButton } from '../../../ui/button';
import { ChildDevice } from '../data/parent.models';

/**
 * `parent_home.trust_section`: which phone is actually reporting for this
 * child. Detaching is a real `DELETE /devices/{id}` — the caller reloads.
 */
@Component({
  selector: 'q-trust',
  imports: [TranslatePipe, QButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (items().length === 0) {
      <div class="q-card q-empty">
        <span class="q-empty__emoji" aria-hidden="true">📱</span>
        <span>{{ LocaleKeys.parentDashboard.trustNoDevices | q }}</span>
      </div>
    }

    <ul class="list">
      @for (device of items(); track device.id) {
        <li class="q-card row">
          <div class="lines">
            <strong>{{ device.name }}</strong>
            <span [class.ok]="device.isActive">
              {{
                (device.isActive
                  ? LocaleKeys.parentDashboard.trustedDevice
                  : LocaleKeys.parentDashboard.noActiveDevice
                ) | q
              }}
            </span>
            @if (device.lastSeen) {
              <span class="when">
                {{ LocaleKeys.parentDashboard.lastSeen | q: { time: when(device.lastSeen) } }}
              </span>
            }
          </div>
          <q-button variant="ghost" [block]="false" (pressed)="detach.emit(device.id)">
            {{ 'common.delete' | q }}
          </q-button>
        </li>
      }
    </ul>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
      }
      .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--q-space-2);
        padding-block: var(--q-space-3);
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .lines strong {
        font-size: 16px;
        font-weight: 900;
        line-height: 1.35;
      }
      .lines span {
        font-size: 13.5px;
        color: var(--q-text-secondary);
        font-weight: 700;
      }
      .lines span.ok {
        color: var(--q-success);
      }
      .when {
        font-size: var(--q-size-xs) !important;
        color: var(--q-text-hint);
      }
    `,
  ],
})
export class QTrust {
  private readonly i18n = inject(I18nService);

  readonly items = input<readonly ChildDevice[]>([]);

  protected readonly LocaleKeys = LocaleKeys;
  protected readonly when = (iso: string | null): string => timeAgo(iso, this.i18n);

  @Output() readonly detach = new EventEmitter<string>();
}
