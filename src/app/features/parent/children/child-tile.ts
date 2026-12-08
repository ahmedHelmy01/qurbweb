import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  computed,
  inject,
  input,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { timeAgo } from '../../../core/i18n/time-ago';
import { ParentChild } from '../data/parent.models';
import { ChildDream } from '../../shared/dream/dream.models';
import { QChildFacts } from './child-facts';
import { displayAge, stageLabel } from './child-labels';

/**
 * `manage_child_tile.dart`: face, name, age and stage, plus the one action the
 * endpoints support — the invite code. `GET /children/{id}` brings the birth date
 * and the gender and `children/{id}/dream` the dream, each shown once it lands.
 */
@Component({
  selector: 'q-manage-child-tile',
  imports: [QChildFacts, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="q-card tile" [class.tile--on]="active()">
      <div class="head">
        <button type="button" class="main" (click)="picked.emit(child().id)">
          <span class="face" aria-hidden="true">{{ child().avatarEmoji }}</span>
          <span class="grow">
            <strong class="name">{{ child().name }}</strong>
            <span class="line">
              @if (age()) {
                <span>{{ age() }}</span>
              }
              <span class="badge">{{ stage() }}</span>
              @if (child().isOnline) {
                <span class="dot dot--live" aria-hidden="true"></span>
              } @else if (child().lastSeenAt) {
                <span>{{ LocaleKeys.parentDashboard.lastSeen | q: { time: lastSeen() } }}</span>
              } @else {
                <span>{{ LocaleKeys.parentHome.neverConnected | q }}</span>
              }
            </span>
          </span>
        </button>

        <div class="actions">
          <button type="button" class="invite" (click)="invited.emit(child().id)">
            <span aria-hidden="true">🔑</span>
            {{ LocaleKeys.parentChildCard.inviteCode | q }}
          </button>
          <button
            type="button"
            class="icon-btn"
            [attr.aria-label]="LocaleKeys.common.edit | q"
            (click)="edited.emit(child().id)"
          >
            {{ LocaleKeys.common.edit | q }}
          </button>
          <button
            type="button"
            class="icon-btn icon-btn--danger"
            [attr.aria-label]="LocaleKeys.common.delete | q"
            (click)="removed.emit(child().id)"
          >
            {{ LocaleKeys.common.delete | q }}
          </button>
        </div>
      </div>

      @if (confirmingDelete()) {
        <div class="confirm-bar" role="region">
          <span>{{ LocaleKeys.common.delete | q }} {{ child().name }}؟</span>
          <div class="confirm-actions">
            <button type="button" class="icon-btn" (click)="deleteCancelled.emit()">
              {{ LocaleKeys.common.cancel | q }}
            </button>
            <button
              type="button"
              class="icon-btn icon-btn--danger"
              [disabled]="busy()"
              (click)="deleteConfirmed.emit(child().id)"
            >
              {{ LocaleKeys.common.confirm | q }}
            </button>
          </div>
        </div>
      }

      <q-child-facts [child]="child()" [record]="record()" [dream]="dream()" />
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .tile {
        display: flex;
        flex-direction: column;
        gap: var(--q-space-2);
        border: 1px solid var(--q-border);
      }
      .tile--on {
        border-color: var(--q-primary);
        box-shadow: var(--q-shadow-card);
      }
      .head {
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
      }
      .main {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: var(--q-space-3);
        border: 0;
        background: none;
        font: inherit;
        text-align: start;
        cursor: pointer;
        padding: 0;
      }
      .face {
        display: grid;
        place-items: center;
        inline-size: 48px;
        block-size: 48px;
        border-radius: var(--q-radius-sm);
        background: var(--q-primary-light);
        font-size: var(--q-size-xl);
      }
      .grow {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .name {
        font-size: var(--q-size-md);
        font-weight: 800;
        color: var(--q-text);
      }
      .line {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        font-size: var(--q-size-xs);
        color: var(--q-text-secondary);
      }
      .badge {
        padding: 1px 8px;
        border-radius: var(--q-radius-pill);
        background: var(--q-primary-light);
        color: var(--q-primary-dark);
        font-weight: 700;
      }
      .dot {
        inline-size: 8px;
        block-size: 8px;
        border-radius: var(--q-radius-pill);
        background: var(--q-text-hint);
      }
      .dot--live {
        background: var(--q-success);
      }
      .actions {
        flex: none;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--q-space-2);
      }
      .invite {
        flex: none;
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        border: 1px solid var(--q-primary-light);
        border-radius: var(--q-radius-pill);
        background: var(--q-surface);
        color: var(--q-primary-dark);
        font: inherit;
        font-size: var(--q-size-xs);
        font-weight: 800;
        padding: 6px 12px;
        cursor: pointer;
      }
      .icon-btn {
        border: 1px solid var(--q-border);
        border-radius: var(--q-radius-pill);
        background: var(--q-surface);
        color: var(--q-text-secondary);
        font: inherit;
        font-size: var(--q-size-xs);
        font-weight: 700;
        padding: 6px 10px;
        cursor: pointer;
      }
      .icon-btn--danger {
        color: var(--q-error);
        border-color: color-mix(in srgb, var(--q-error) 35%, transparent);
      }
      .confirm-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--q-space-2);
        padding: 8px 12px;
        border-radius: var(--q-radius-sm);
        background: color-mix(in srgb, var(--q-error) 8%, transparent);
        font-size: var(--q-size-xs);
        font-weight: 700;
        color: var(--q-error);
      }
      .confirm-actions {
        display: flex;
        gap: var(--q-space-2);
      }
    `,
  ],
})
export class QManageChildTile {
  protected readonly LocaleKeys = LocaleKeys;

  readonly child = input.required<ParentChild>();
  readonly record = input<ParentChild | null>(null);
  readonly dream = input<ChildDream | null>(null);
  readonly active = input(false);
  readonly confirmingDelete = input(false);
  readonly busy = input(false);

  @Output() readonly picked = new EventEmitter<string>();
  @Output() readonly invited = new EventEmitter<string>();
  @Output() readonly edited = new EventEmitter<string>();
  @Output() readonly removed = new EventEmitter<string>();
  @Output() readonly deleteConfirmed = new EventEmitter<string>();
  @Output() readonly deleteCancelled = new EventEmitter<void>();

  private readonly i18n = inject(I18nService);

  protected readonly lastSeen = computed(() => timeAgo(this.child().lastSeenAt, this.i18n));

  protected readonly age = computed(() => displayAge(this.i18n, this.child(), this.record()));

  protected readonly stage = computed(() =>
    stageLabel(this.i18n, this.record()?.stage || this.child().stage),
  );
}
