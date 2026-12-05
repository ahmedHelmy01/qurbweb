import { Injectable, inject, signal } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../../core/network/error-mapper';
import { FamilyMember } from '../../data/parent.models';
import { ParentRepository } from '../../data/parent.repository';
import { CoParentInvite } from './family.models';
import { FamilyRepository } from './family.repository';

/**
 * One read of the family page, then the writes answer themselves. The store is
 * the only place that knows a save failed, so a card shows the server's message
 * and the old value stays on screen instead of lying about it.
 */
@Injectable({ providedIn: 'root' })
export class FamilyStore {
  private readonly family = inject(FamilyRepository);
  private readonly parents = inject(ParentRepository);
  private readonly i18n = inject(I18nService);

  readonly timezone = signal('');
  readonly invite = signal<CoParentInvite | null>(null);
  readonly members = signal<readonly FamilyMember[]>([]);

  readonly loading = signal(false);
  readonly zoneBusy = signal(false);
  readonly inviteBusy = signal(false);
  readonly removing = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  private loaded: Promise<void> | null = null;

  /** A visit reads the page once; `refresh` is the pull and the retry button. */
  load(force = false): Promise<void> {
    if (this.loaded && !force) return this.loaded;
    this.loaded = this.fetch();
    return this.loaded;
  }

  refresh(): Promise<void> {
    this.loaded = this.fetch();
    return this.loaded;
  }

  async saveTimezone(value: string): Promise<boolean> {
    const zone = value.trim();
    if (zone === '' || this.zoneBusy()) return false;

    this.zoneBusy.set(true);
    this.error.set(null);
    const result = await this.family.saveTimezone(zone);
    this.zoneBusy.set(false);

    if (!result.ok) return this.fail(result.error.message, LocaleKeys.parentFamily.timezoneError);
    // A write that echoes nothing still changed what the family runs on.
    this.timezone.set(result.data === '' ? zone : result.data);
    return true;
  }

  async generateInvite(email: string): Promise<boolean> {
    if (this.inviteBusy()) return false;

    this.inviteBusy.set(true);
    this.error.set(null);
    const result = await this.family.createInvite(email.trim());
    this.inviteBusy.set(false);

    if (!result.ok) return this.fail(result.error.message, LocaleKeys.parentFamily.inviteError);
    if (result.data) this.invite.set(result.data);
    return true;
  }

  async cancelInvite(): Promise<boolean> {
    if (this.inviteBusy()) return false;

    this.inviteBusy.set(true);
    this.error.set(null);
    const result = await this.family.cancelInvite();
    this.inviteBusy.set(false);

    if (!result.ok) return this.fail(result.error.message, LocaleKeys.parentFamily.cancelError);
    this.invite.set(result.data);
    return true;
  }

  async removeMember(memberId: string): Promise<boolean> {
    if (this.removing() !== null) return false;

    this.removing.set(memberId);
    this.error.set(null);
    const result = await this.family.removeMember(memberId);
    this.removing.set(null);

    if (!result.ok) return this.fail(result.error.message, LocaleKeys.parentFamily.memberError);
    this.members.update((list) => list.filter((member) => member.id !== memberId));
    return true;
  }

  private async fetch(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const [zone, invite, members] = await Promise.all([
      this.family.timezone(),
      this.family.invite(),
      this.parents.familyMembers(),
    ]);
    this.loading.set(false);

    if (zone.ok && zone.data !== '') this.timezone.set(zone.data);
    if (invite.ok) this.invite.set(invite.data);
    if (members.ok) this.members.set(members.data);

    for (const result of [zone, invite, members]) {
      if (!result.ok) this.fail(result.error.message, LocaleKeys.parentFamily.loadError);
    }
  }

  /** `false` so the caller's success banner only ever shows on a real success. */
  private fail(message: string | null, fallback: LocaleKey): false {
    this.error.set(resolveMessage(message || this.i18n.t(fallback), this.i18n));
    return false;
  }
}
