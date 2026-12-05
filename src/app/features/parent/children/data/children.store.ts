import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { ApiResult } from '../../../../core/network/api-result';
import { failureReason, resolveMessage } from '../../../../core/network/error-mapper';
import { ActiveChildStore } from '../../data/active-child.store';
import { ParentChild } from '../../data/parent.models';
import { ChildDream } from '../../../shared/dream/dream.models';
import { NewChild, ParentChildrenRepository } from './children.repository';

/**
 * The invite sheet of one child: what the server answered, and whether it refused
 * the read. A 403 is kept apart from any other failure because Flutter drops the
 * regenerate action in that case instead of offering a button that cannot work.
 */
export interface InviteState {
  readonly code: string | null;
  readonly error: string | null;
  readonly forbidden: boolean;
  readonly loading: boolean;
}

/** The code the answer carried, shown once before it can disappear behind a 403. */
export interface CreatedCode {
  readonly childId: string;
  readonly name: string;
  readonly code: string;
}

/**
 * `children_provider.dart` for the manage screen: the family list, one
 * `GET /children/{id}` and one `GET /children/{id}/dream` per child, and the
 * invite code of the opened child. Every number on the screen comes from those
 * reads — nothing here is computed locally.
 */
@Injectable({ providedIn: 'root' })
export class ManageChildrenStore {
  private readonly repository = inject(ParentChildrenRepository);
  private readonly family = inject(ActiveChildStore);
  private readonly i18n = inject(I18nService);

  readonly details = signal<Record<string, ParentChild>>({});
  readonly dreams = signal<Record<string, ChildDream | null>>({});
  readonly invite = signal<Record<string, InviteState>>({});
  readonly openedFor = signal<string | null>(null);
  readonly created = signal<CreatedCode | null>(null);
  readonly busy = signal(false);
  readonly detailsError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);

  readonly openedInvite = computed(() => {
    const childId = this.openedFor();
    return childId === null ? null : (this.invite()[childId] ?? null);
  });

  /** `familyChildrenProvider` plus the per-child record and dream behind each tile. */
  async load(): Promise<void> {
    await this.family.load();
    await Promise.all([this.readDetails(), this.readDreams()]);
  }

  async refresh(): Promise<void> {
    await this.family.load(true);
    await Promise.all([this.readDetails(), this.readDreams()]);
  }

  /** `InviteCodeDialog`: opening a child that was read already shows the cached code. */
  async openInvite(childId: string): Promise<void> {
    this.openedFor.set(childId);
    if (this.invite()[childId]) return;
    await this.readInvite(childId);
  }

  closeInvite(): void {
    this.openedFor.set(null);
  }

  dismissCreated(): void {
    this.created.set(null);
  }

  /** `regenerateInviteCode` — the sheet keeps the old code if the server refuses. */
  async regenerate(childId: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.actionError.set(null);
    const result = await this.repository.regenerateInviteCode(childId);
    this.busy.set(false);
    if (result.ok) {
      this.setInvite(childId, { code: result.data, error: null, forbidden: false, loading: false });
      return;
    }
    this.actionError.set(resolveMessage(result.error.message, this.i18n));
  }

  /**
   * `AddChildDialog._save`: the answer's code is surfaced straight away, with the
   * created name — or the name the parent typed when the record came back empty.
   */
  async add(values: NewChild): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.actionError.set(null);
    const result = await this.repository.addChild(values);
    this.busy.set(false);
    if (!result.ok) {
      this.actionError.set(resolveMessage(result.error.message, this.i18n));
      return false;
    }
    await this.refresh();
    const created = result.data.child;
    const code = result.data.inviteCode;
    if (created !== null && code !== null) {
      this.setInvite(created.id, { code, error: null, forbidden: false, loading: false });
      this.created.set({ childId: created.id, name: created.name || values.name, code });
    }
    return true;
  }

  async update(childId: string, values: NewChild): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.actionError.set(null);
    const result = await this.repository.updateChild(childId, values);
    this.busy.set(false);
    if (!result.ok) {
      this.actionError.set(resolveMessage(result.error.message, this.i18n));
      return false;
    }
    await this.refresh();
    return true;
  }

  async remove(childId: string): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.actionError.set(null);
    const result = await this.repository.removeChild(childId);
    this.busy.set(false);
    if (!result.ok) {
      this.actionError.set(resolveMessage(result.error.message, this.i18n));
      return false;
    }
    if (this.openedFor() === childId) this.openedFor.set(null);
    await this.refresh();
    return true;
  }

  private async readDetails(): Promise<void> {
    const rows = this.family.children();
    const reads = await Promise.all(rows.map((child) => this.repository.details(child.id)));
    const byId: Record<string, ParentChild> = {};
    reads.forEach((read, index) => {
      if (read.ok && read.data !== null) byId[rows[index].id] = read.data;
    });
    this.details.set(byId);
    this.detailsError.set(firstFailure(reads, this.i18n));
  }

  /**
   * One `GET /children/{id}/dream` per child, in the same sweep as the records.
   * A child who has not picked answers `{}` and is stored as `null`, so the tile
   * stays silent instead of showing a preset dream — and a refused read is silence
   * too, because the parent has no way to write a dream and nothing to correct.
   */
  private async readDreams(): Promise<void> {
    const rows = this.family.children();
    const reads = await Promise.all(rows.map((child) => this.repository.dream(child.id)));
    const byId: Record<string, ChildDream | null> = {};
    reads.forEach((read, index) => {
      if (read.ok) byId[rows[index].id] = read.data;
    });
    this.dreams.set(byId);
  }

  private async readInvite(childId: string): Promise<void> {
    this.setInvite(childId, { code: null, error: null, forbidden: false, loading: true });
    const result = await this.repository.inviteCode(childId);
    this.setInvite(
      childId,
      result.ok
        ? { code: result.data, error: null, forbidden: false, loading: false }
        : {
            code: null,
            error: resolveMessage(result.error.message, this.i18n),
            forbidden: result.error.statusCode === 403,
            loading: false,
          },
    );
  }

  private setInvite(childId: string, state: InviteState): void {
    this.invite.update((current) => ({ ...current, [childId]: state }));
  }
}

/** One error card for the whole section: the first record that did not arrive. */
const firstFailure = (
  reads: readonly ApiResult<ParentChild | null>[],
  i18n: I18nService,
): string | null => {
  for (const read of reads) {
    const reason = failureReason(read, i18n);
    if (reason !== null) return reason;
  }
  return null;
};
