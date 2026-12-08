import { Injectable, inject, signal } from '@angular/core';
import { QuranSurah } from '../../shared/support/data/support.models';
import { SupportRepository } from '../../shared/support/data/support.repository';

const STORAGE_KEY = 'qurb.quran_surahs.v1';

/**
 * Fetches `GET /quran-surahs` once (114 surahs `{number, name, ayah_count}`)
 * and keeps it cached in memory + localStorage so hifz screens never re-fetch
 * or hardcode the surah list.
 */
@Injectable({ providedIn: 'root' })
export class QuranSurahsStore {
  private readonly repo = inject(SupportRepository, { optional: true });

  readonly surahs = signal<readonly QuranSurah[]>(readCached());

  private inflight: Promise<void> | null = null;

  load(): Promise<void> {
    if (this.surahs().length >= 114) return Promise.resolve();
    if (this.inflight) return this.inflight;
    if (!this.repo) return Promise.resolve();

    const call = this.repo
      .quranSurahs()
      .then((result) => {
        if (result.ok && result.data.length > 0) {
          this.surahs.set(result.data);
          writeCached(result.data);
        }
      })
      .finally(() => {
        if (this.inflight === call) this.inflight = null;
      });
    this.inflight = call;
    return call;
  }
}

function readCached(): QuranSurah[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QuranSurah =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as QuranSurah).name === 'string' &&
        typeof (item as QuranSurah).number === 'number' &&
        typeof (item as QuranSurah).ayahCount === 'number',
    );
  } catch {
    return [];
  }
}

function writeCached(list: readonly QuranSurah[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Storage quota / private mode is non-fatal.
  }
}
