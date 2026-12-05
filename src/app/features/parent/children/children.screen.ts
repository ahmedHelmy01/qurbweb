import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { SessionStore } from '../../../core/session/session-store';
import { QPageHeader } from '../../../ui/page-header';
import { QSectionTitle } from '../../../ui/section-title';
import { ActiveChildStore } from '../data/active-child.store';
import { QAddChildSheet } from './add-child';
import { QCreatedChildCode } from './created-code';
import { ManageChildrenStore } from './data/children.store';
import { NewChild } from './data/children.repository';
import { QFamilyTree } from './family-tree';
import { QInviteSheet } from './invite-sheet';
import { QManageChildTile } from './child-tile';

/**
 * `manage_children_screen.dart`: the family tree on top, then the children with
 * their own record behind each tile. Five endpoints drive it — `GET /children`,
 * `GET /children/{id}`, `GET /children/{id}/dream`, `GET|POST /children/{id}/invite-code`
 * and `POST /children` — and the code a new child arrives with is shown before it
 * can go unreadable.
 */
@Component({
  selector: 'q-parent-children-screen',
  imports: [
    QAddChildSheet,
    QCreatedChildCode,
    QFamilyTree,
    QInviteSheet,
    QManageChildTile,
    QPageHeader,
    QSectionTitle,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-page-header [title]="LocaleKeys.parentChildren.manageTitle | q">
      <button type="button" class="refresh" (click)="refresh()">
        {{ LocaleKeys.common.retry | q }}
      </button>
    </q-page-header>

    <div class="q-stack q-page">
      @if (family.loading()) {
        <div class="q-skeleton tree" aria-hidden="true"></div>
      }
      @if (family.error(); as text) {
        <p class="q-banner q-banner--error" role="alert">{{ text }}</p>
      }

      <q-family-tree
        [children]="children()"
        [activeId]="activeId()"
        [rootName]="parentName()"
        [rootEmoji]="parentEmoji()"
        (picked)="pick($event)"
      />

      <q-section-title
        [title]="LocaleKeys.parentChildren.myChildrenTitle | q"
        [action]="LocaleKeys.parentChildren.addChildAction | q"
        (actionPressed)="toggle()"
      />

      @if (adding()) {
        <q-add-child [busy]="store.busy()" (saved)="add($event)" (cancelled)="close()" />
      }
      @if (editInitial(); as draft) {
        <q-add-child
          [initial]="draft"
          [busy]="store.busy()"
          (saved)="saveEdit($event)"
          (cancelled)="closeEdit()"
        />
      }
      @if (store.created(); as fresh) {
        <q-created-child-code [created]="fresh" (dismissed)="store.dismissCreated()" />
      }

      @if (listError(); as text) {
        <p class="q-banner q-banner--error" role="alert">{{ text }}</p>
      }

      @if (children().length === 0 && !family.loading()) {
        <p class="q-muted">{{ LocaleKeys.parentChildren.emptyChildrenAddHint | q }}</p>
      }

      @for (child of children(); track child.id) {
        <q-manage-child-tile
          [child]="child"
          [record]="store.details()[child.id] ?? null"
          [dream]="store.dreams()[child.id] ?? null"
          [active]="child.id === activeId()"
          [confirmingDelete]="confirmDeleteId() === child.id"
          [busy]="store.busy()"
          (picked)="pick($event)"
          (invited)="openInvite($event)"
          (edited)="startEdit($event)"
          (removed)="confirmDeleteId.set($event)"
          (deleteConfirmed)="confirmDelete($event)"
          (deleteCancelled)="confirmDeleteId.set(null)"
        />
      }

      @if (store.openedInvite(); as state) {
        <q-invite-sheet
          [childName]="openedName()"
          [state]="state"
          [busy]="store.busy()"
          [error]="inviteError()"
          (closed)="store.closeInvite()"
          (regenerated)="regenerate()"
        />
      }
    </div>
  `,
  styles: [
    `
      .refresh {
        flex: none;
        border: 1px solid var(--q-border);
        border-radius: var(--q-radius-pill);
        background: var(--q-surface);
        color: var(--q-primary-dark);
        font-size: var(--q-size-xs);
        font-weight: 800;
        padding: 6px 12px;
        cursor: pointer;
      }
      .tree {
        block-size: 180px;
      }
    `,
  ],
})
export default class ManageChildrenScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly store = inject(ManageChildrenStore);
  private readonly family = inject(ActiveChildStore);
  private readonly session = inject(SessionStore);

  protected readonly children = this.family.children;
  protected readonly activeId = this.family.activeId;

  /** Flutter opens a modal dialog; the web keeps the form under the section head. */
  protected readonly adding = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly confirmDeleteId = signal<string | null>(null);

  protected readonly editInitial = computed<NewChild | null>(() => {
    const id = this.editingId();
    if (id === null) return null;
    const base = this.children().find((child) => child.id === id);
    if (!base) return null;
    const detail = this.store.details()[id];
    return {
      name: detail?.name || base.name,
      birthDate: detail?.birthDate ?? base.birthDate ?? null,
      stage: detail?.stage || base.stage || 'school',
      gender: detail?.gender ?? base.gender ?? 'male',
    };
  });

  /** `ManageChildrenScreen._parentName` — the name on the session, never a placeholder. */
  protected readonly parentName = computed(() => this.session.session()?.name ?? '');
  protected readonly parentEmoji = computed(() => this.session.session()?.avatarEmoji ?? '👨‍👩‍👧');

  /** One write error, shown where the parent is looking: the sheet or the list. */
  protected readonly inviteError = computed(() =>
    this.store.openedInvite() ? this.store.actionError() : null,
  );
  protected readonly listError = computed(
    () =>
      this.store.detailsError() ?? (this.store.openedInvite() ? null : this.store.actionError()),
  );

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected async refresh(): Promise<void> {
    await this.store.refresh();
  }

  protected pick(id: string): void {
    this.family.select(id);
  }

  protected toggle(): void {
    this.editingId.set(null);
    this.adding.update((open) => !open);
  }

  protected close(): void {
    this.adding.set(false);
  }

  protected async add(values: NewChild): Promise<void> {
    if (await this.store.add(values)) this.close();
  }

  protected startEdit(childId: string): void {
    this.adding.set(false);
    this.confirmDeleteId.set(null);
    this.editingId.set(childId);
  }

  protected closeEdit(): void {
    this.editingId.set(null);
  }

  protected async saveEdit(values: NewChild): Promise<void> {
    const id = this.editingId();
    if (id === null) return;
    if (await this.store.update(id, values)) this.closeEdit();
  }

  protected async confirmDelete(childId: string): Promise<void> {
    if (await this.store.remove(childId)) {
      this.confirmDeleteId.set(null);
      if (this.editingId() === childId) this.editingId.set(null);
    }
  }

  protected async openInvite(childId: string): Promise<void> {
    await this.store.openInvite(childId);
  }

  protected async regenerate(): Promise<void> {
    const childId = this.store.openedFor();
    if (childId !== null) await this.store.regenerate(childId);
  }

  /** The sheet is only ever open for a child on the list, so the name is known. */
  protected readonly openedName = computed(() => {
    const childId = this.store.openedFor();
    return this.children().find((child) => child.id === childId)?.name ?? '';
  });
}
