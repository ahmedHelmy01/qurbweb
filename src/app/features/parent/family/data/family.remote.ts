import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { parentEndpoints } from '../../../../core/network/endpoints/parent.endpoints';
import { ApiService } from '../../../../core/network/api.service';

/**
 * The family-level calls that no other feature owns: the shared zone, the
 * co-parent invite and one member's seat. One line per endpoint, no parsing —
 * the repository is the only caller.
 */
@Injectable({ providedIn: 'root' })
export class FamilyRemote {
  private readonly api = inject(ApiService);

  timezone(): Observable<unknown> {
    return this.api.get(parentEndpoints.familyTimezone);
  }

  setTimezone(value: string): Observable<unknown> {
    return this.api.put(parentEndpoints.familyTimezone, { timezone: value });
  }

  invite(): Observable<unknown> {
    return this.api.get(parentEndpoints.coParentInvite);
  }

  /** `email` is optional: a code alone is what the join screen asks for. */
  createInvite(email: string): Observable<unknown> {
    return this.api.post(parentEndpoints.coParentInvite, email === '' ? {} : { email });
  }

  cancelInvite(): Observable<unknown> {
    return this.api.delete(parentEndpoints.coParentInvite);
  }

  removeMember(memberId: string): Observable<unknown> {
    return this.api.delete(parentEndpoints.familyMember(memberId));
  }
}
