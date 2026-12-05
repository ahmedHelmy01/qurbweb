import { Injectable, inject, signal } from '@angular/core';
import { PrayerTimes } from '../support/data/support.models';
import { SupportRepository } from '../support/data/support.repository';

/**
 * One day of prayer windows, read once and shared by both flavors — the child's
 * own chips and the parent's checklist ask the same `prayer-times` route, so the
 * payload is kept here instead of fetched twice.
 *
 * There is deliberately no error signal: the clock is decoration on a chip whose
 * logging works without it, so a failed read leaves `times` null and the chips
 * print exactly what they printed before the service existed.
 */
@Injectable({ providedIn: 'root' })
export class PrayerTimesStore {
  private readonly repository = inject(SupportRepository);

  readonly times = signal<PrayerTimes | null>(null);

  private loaded: Promise<void> | null = null;

  /** The day only changes at midnight, so a visit reads it once; `force` is the refresh button. */
  load(force = false): Promise<void> {
    if (!force && this.loaded) return this.loaded;
    this.loaded = this.fetch();
    return this.loaded;
  }

  private async fetch(): Promise<void> {
    const result = await this.repository.prayerTimes();
    if (result.ok) this.times.set(result.data);
  }
}
