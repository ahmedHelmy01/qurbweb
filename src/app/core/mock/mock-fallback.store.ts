import { Injectable, computed, signal } from '@angular/core';

/**
 * Records the exact routes the live server answered 404 for and the local
 * fallback had to cover. The banner reads this so a simulated answer is never
 * mistaken for real backend data.
 */
@Injectable({ providedIn: 'root' })
export class MockFallbackStore {
  private readonly _used = signal<readonly string[]>([]);

  /** Human labels, one per missing service, in first-hit order. */
  readonly used = this._used.asReadonly();

  readonly count = computed(() => this._used().length);

  record(label: string): void {
    if (this._used().includes(label)) return;
    this._used.update((list) => [...list, label]);
  }

  reset(): void {
    this._used.set([]);
  }
}
