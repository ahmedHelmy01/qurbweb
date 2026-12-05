import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { resolveMessage } from '../../../core/network/error-mapper';
import { ParentChild } from '../data/parent.models';
import { ParentRepository } from '../data/parent.repository';

/**
 * The children list is shared by every parent tab — the Flutter app keeps it in
 * one provider too, so switching child on «الlocations» also switches the
 * checklist, reports and hifz tabs. `ensureLoaded()` de-duplicates the call, so
 * mounting three tabs in one navigation fetches `GET /children` once.
 */
@Injectable({ providedIn: 'root' })
export class ActiveChildStore {
  private readonly repository = inject(ParentRepository);
  private readonly i18n = inject(I18nService);

  readonly children = signal<readonly ParentChild[]>([]);
  readonly activeId = signal<string | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly activeChild = computed(
    () => this.children().find((child) => child.id === this.activeId()) ?? null,
  );

  private inflight: Promise<void> | null = null;

  load(force = false): Promise<void> {
    if (!force && this.inflight) return this.inflight;
    if (!force && this.children().length > 0) return Promise.resolve();
    const request = this.fetch().finally(() => {
      if (this.inflight === request) this.inflight = null;
    });
    this.inflight = request;
    return request;
  }

  select(id: string): void {
    this.activeId.set(id);
  }

  /** Applies a fresh list without clobbering a child the parent just picked. */
  private async fetch(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const result = await this.repository.children();
    if (result.ok) {
      this.children.set(result.data);
      const picked = this.activeId();
      if (!picked || !result.data.some((child) => child.id === picked)) {
        this.activeId.set(result.data[0]?.id ?? null);
      }
    } else {
      this.error.set(resolveMessage(result.error.message, this.i18n));
    }
    this.loading.set(false);
  }
}
