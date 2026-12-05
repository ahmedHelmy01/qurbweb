import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { SessionStore } from '../../../core/session/session-store';
import { FamilyMember } from '../data/parent.models';
import { QButton } from '../../../ui/button';
import { QSectionTitle } from '../../../ui/section-title';
import { FamilyStore } from './data/family.store';

/**
 * `GET api/v1/family/members` and `DELETE api/v1/family/members/{id}`. The row
 * only ever gets a button when the server can actually take that seat away:
 * detaching a child has no endpoint and detaching yourself is refused, so both
 * rows stay read-only.
 */
@Component({
  selector: 'q-members-card',
  imports: [TranslatePipe, QButton, QSectionTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="q-stack">
      <q-section-title [title]="LocaleKeys.parentFamily.membersSection | q" [sub]="countLabel()" />

      @for (member of store.members(); track member.id) {
        <div class="q-card row">
          <span class="who">
            <strong>{{ member.name || '—' }}</strong>
            <span class="q-chip">{{ roleLabel(member) }}</span>
          </span>
          @if (detachable(member)) {
            <q-button
              variant="outline"
              [block]="false"
              [loading]="store.removing() === member.id"
              (pressed)="remove(member)"
            >
              {{ LocaleKeys.parentFamily.removeMember | q }}
            </q-button>
          }
        </div>
      } @empty {
        @if (!store.loading()) {
          <p class="q-muted">{{ LocaleKeys.parentFamily.membersEmpty | q }}</p>
        }
      }

      @if (removed(); as message) {
        <p class="q-banner q-banner--success" role="status">{{ message }}</p>
      }
    </section>
  `,
  styles: [
    `
      .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--q-space-3);
        padding: var(--q-space-3) var(--q-space-4);
        margin-block-end: var(--q-space-2);
      }
      .who {
        display: flex;
        align-items: center;
        gap: var(--q-space-2);
        min-width: 0;
      }
      .who strong {
        font-size: var(--q-size-sm);
        font-weight: 800;
        color: var(--q-text);
      }
    `,
  ],
})
export class QMembersCard implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  protected readonly store = inject(FamilyStore);
  private readonly i18n = inject(I18nService);
  private readonly session = inject(SessionStore);

  protected readonly removed = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected countLabel(): string {
    return String(this.store.members().length);
  }

  /** Only another adult's seat has a route that answers — your own and a child's do not. */
  protected detachable(member: FamilyMember): boolean {
    return member.id !== '' && member.role !== 'child' && member.id !== this.session.userId();
  }

  protected roleLabel(member: FamilyMember): string {
    if (member.role === 'co_parent') return this.i18n.t(LocaleKeys.parentFamily.roleCoParent);
    return member.role === 'child'
      ? this.i18n.t(LocaleKeys.account.roleChild)
      : this.i18n.t(LocaleKeys.account.roleParent);
  }

  protected async remove(member: FamilyMember): Promise<void> {
    if (!confirm(this.i18n.t(LocaleKeys.parentFamily.removeConfirm))) return;
    this.removed.set(null);
    if (!(await this.store.removeMember(member.id))) return;
    this.removed.set(this.i18n.t(LocaleKeys.parentFamily.memberRemoved));
  }
}
