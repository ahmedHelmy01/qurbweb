import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../../core/i18n/locale-keys';
import { callApi } from '../../../../core/network/call-api';
import { FamilyRemote } from './family.remote';
import { parseInvite, parseTimezone } from './family.models';

/**
 * The family slice: every call answers an `ApiResult`, so a refused timezone
 * write or a revoked invite reaches the store as data instead of a thrown error.
 */
@Injectable({ providedIn: 'root' })
export class FamilyRepository {
  private readonly remote = inject(FamilyRemote);

  private readonly errors = {
    load: LocaleKeys.parentFamily.loadError,
    saveZone: LocaleKeys.parentFamily.timezoneError,
    create: LocaleKeys.parentFamily.inviteError,
    cancel: LocaleKeys.parentFamily.cancelError,
    member: LocaleKeys.parentFamily.memberError,
  };

  timezone() {
    return callApi(this.remote.timezone(), parseTimezone, this.errors.load);
  }

  saveTimezone(value: string) {
    return callApi(this.remote.setTimezone(value), parseTimezone, this.errors.saveZone);
  }

  invite() {
    return callApi(this.remote.invite(), parseInvite, this.errors.load);
  }

  createInvite(email: string) {
    return callApi(this.remote.createInvite(email), parseInvite, this.errors.create);
  }

  /** The answer is read as an invite so a server that echoes `null` is believed. */
  cancelInvite() {
    return callApi(this.remote.cancelInvite(), parseInvite, this.errors.cancel);
  }

  removeMember(memberId: string) {
    return callApi(this.remote.removeMember(memberId), () => true, this.errors.member);
  }
}
