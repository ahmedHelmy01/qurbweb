import { Injectable, signal } from '@angular/core';

/**
 * The web twin of `networkStatusProvider`: one signal every shell, overlay and
 * outbox listens to. `navigator.onLine` + the `online`/`offline` window events
 * are the only signal a browser gives — no DNS probe is possible without a
 * round-trip, so this answers "is the NIC up?", and the `health` probe on the
 * account screen answers "is the server up?".
 *
 * The overlay reads this signal, so the banner appears on the event and — the
 * point of the exercise — disappears as soon as the event fires back.
 */
@Injectable({ providedIn: 'root' })
export class OnlineStatusService {
  readonly online = signal(true);

  constructor() {
    if (typeof navigator !== 'undefined') {
      this.online.set(navigator.onLine !== false);
    }
    if (typeof window === 'undefined') return;
    window.addEventListener('online', () => this.online.set(true));
    window.addEventListener('offline', () => this.online.set(false));
  }
}
