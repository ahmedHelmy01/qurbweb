import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SessionStore } from '../../../../core/session/session-store';
import { ApiService } from '../../../../core/network/api.service';
import { parentEndpoints } from '../../../../core/network/endpoints/parent.endpoints';
import { childEndpoints } from '../../../../core/network/endpoints/shared.endpoints';

/**
 * The two halves of the same service. Flutter keeps them in separate apps and
 * each talks to its own path: the parents' inbox is `family/messages`, the
 * child's is `child/messages`. One browser session is one role at a time, so
 * the active session picks the path and both flavors get the same screen.
 */
@Injectable({ providedIn: 'root' })
export class ChatRemote {
  private readonly api = inject(ApiService);
  private readonly session = inject(SessionStore);

  thread(): Observable<unknown> {
    return this.api.get(this.path());
  }

  /** The live route validates `body`; answering the field as `message` is a 422. */
  send(text: string): Observable<unknown> {
    return this.api.post(this.path(), { body: text });
  }

  private path(): string {
    return this.session.role() === 'child'
      ? childEndpoints.conversations
      : parentEndpoints.familyMessages;
  }
}
