import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../core/network/error-mapper';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QChildTabs } from '../../../ui/child-tabs';
import { QErrorBox } from '../../../ui/error-box';
import { ActiveChildStore } from '../data/active-child.store';
import { Coordinate, Crossing, Place } from '../data/parent.models';
import { ParentRepository } from '../data/parent.repository';
import { QCrossingsList } from './crossings-list';
import { QLiveCard } from './live-card';
import { QPlacesPanel } from './places-panel';

type Body = Record<string, unknown>;

/** The Flutter client polls the request status; this is the same cadence. */
const POLL_MS = 2_000;
const POLL_TRIES = 5;

/**
 * `parent_location_screen.dart`: the live fix for the picked child, the «اطمّن»
 * request with its status polling, today's place crossings and the saved places.
 */
@Component({
  selector: 'q-locations-screen',
  imports: [TranslatePipe, QErrorBox, QChildTabs, QCrossingsList, QLiveCard, QPlacesPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      <header>
        <h1>{{ LocaleKeys.parentLocation.title | q }}</h1>
        <p class="q-muted">{{ LocaleKeys.parentLocation.subtitle | q }}</p>
      </header>

      @if (error(); as message) {
        <q-error-box [text]="message" />
      }

      <q-child-tabs
        [children]="childList()"
        [activeId]="activeChildId()"
        (selected)="select($event)"
      />

      <q-live-card
        [childName]="activeChildName()"
        [coordinate]="liveSpot()"
        [status]="status()"
        [kind]="statusKind()"
        [busy]="sending()"
        (reassure)="reassure()"
      />

      <q-crossings-list [rows]="crossings()" />

      <q-places-panel
        [places]="placeList()"
        [busy]="addingPlace()"
        (add)="addPlace($event)"
        (remove)="removePlace($event)"
      />
    </main>
  `,
  styles: [
    `
      header h1 {
        margin-block-end: 2px;
      }
    `,
  ],
})
export default class LocationsScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;

  private readonly store = inject(ActiveChildStore);
  private readonly repository = inject(ParentRepository);
  private readonly i18n = inject(I18nService);
  private readonly placesPanel = viewChild.required(QPlacesPanel);

  protected readonly childList = this.store.children;
  protected readonly activeChildId = this.store.activeId;
  protected readonly activeChildName = computed(() => this.store.activeChild()?.name ?? '');

  protected readonly activeSpot = signal<Coordinate | null>(null);
  protected readonly spots = signal<readonly Coordinate[]>([]);
  protected readonly crossings = signal<readonly Crossing[]>([]);
  protected readonly placeList = signal<readonly Place[]>([]);
  protected readonly status = signal<string | null>(null);
  protected readonly statusKind = signal<'info' | 'success' | 'error'>('info');
  protected readonly sending = signal(false);
  protected readonly addingPlace = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly liveSpot = computed(() => {
    const direct = this.activeSpot();
    const child = this.store.activeChild();
    if (direct) return child ? { ...direct, isOnline: child.isOnline } : direct;
    const fromFamily = this.spots().find((spot) => spot.childId === this.activeChildId()) ?? null;
    if (fromFamily && child) return { ...fromFamily, isOnline: child.isOnline };
    return fromFamily;
  });

  async ngOnInit(): Promise<void> {
    await this.store.load();
    await Promise.all([this.loadLive(), this.loadPlaces()]);
    await this.loadChildScoped();
  }

  async select(id: string): Promise<void> {
    this.store.select(id);
    this.status.set(null);
    this.activeSpot.set(null);
    await this.loadChildScoped();
  }

  private async loadLive(): Promise<void> {
    const id = this.activeChildId();
    const child = this.store.activeChild();
    if (id) {
      const one = await this.repository.childLocation(id, child?.name ?? '', child?.isOnline ?? false);
      if (one.ok) {
        this.activeSpot.set(one.data);
        return;
      }
    }
    const result = await this.repository.coordinates();
    if (result.ok) this.spots.set(result.data);
    else this.show(result.error.message, LocaleKeys.parentLocation.errLive);
  }

  private async loadPlaces(): Promise<void> {
    const result = await this.repository.places();
    if (result.ok) this.placeList.set(result.data);
    else this.show(result.error.message, LocaleKeys.parentLocation.errPlacesLoad);
  }

  private async loadChildScoped(): Promise<void> {
    const id = this.activeChildId();
    if (!id) return;
    const child = this.store.activeChild();
    const [crossings, location] = await Promise.all([
      this.repository.crossings(id),
      this.repository.childLocation(id, child?.name ?? '', child?.isOnline ?? false),
    ]);
    if (crossings.ok) this.crossings.set(crossings.data);
    if (location.ok) this.activeSpot.set(location.data);
  }

  async reassure(): Promise<void> {
    const id = this.activeChildId();
    if (!id || this.sending()) return;
    this.sending.set(true);
    this.statusKind.set('info');
    this.status.set(this.i18n.t(LocaleKeys.parentLocation.statusSending));
    try {
      await this.sendRequest(id);
    } finally {
      this.sending.set(false);
    }
  }

  private async sendRequest(childId: string): Promise<void> {
    const sent = await this.repository.requestLocation(childId);
    if (!sent.ok) {
      this.fail(this.i18n.t(LocaleKeys.parentLocation.errSendRequest));
      return;
    }
    if (!sent.data.id) {
      this.fail(this.i18n.t(LocaleKeys.parentLocation.sentNoId));
      return;
    }
    this.status.set(this.i18n.t(LocaleKeys.parentLocation.statusPending));
    await this.poll(sent.data.id);
  }

  private async poll(requestId: string): Promise<void> {
    for (let try_ = 0; try_ < POLL_TRIES; try_ += 1) {
      await sleep(POLL_MS);
      const result = await this.repository.requestStatus(requestId);
      if (!result.ok) {
        this.fail(resolveMessage(result.error.message, this.i18n));
        return;
      }
      if (!result.data.isPending) {
        this.statusKind.set('success');
        this.status.set(this.i18n.t(LocaleKeys.parentLocation.statusAnswered));
        await this.loadLive();
        return;
      }
    }
    this.fail(this.i18n.t(LocaleKeys.parentLocation.errRequestStatus));
  }

  async addPlace(body: Body): Promise<void> {
    this.addingPlace.set(true);
    const result = await this.repository.addPlace(body);
    if (result.ok) {
      await this.loadPlaces();
      this.placesPanel().clear();
    } else {
      this.show(result.error.message, LocaleKeys.parentLocation.errAddPlace);
    }
    this.addingPlace.set(false);
  }

  async removePlace(id: string): Promise<void> {
    if (!confirm(this.i18n.t(LocaleKeys.common.delete))) return;
    const result = await this.repository.removePlace(id);
    if (result.ok) await this.loadPlaces();
    else this.show(result.error.message, LocaleKeys.parentLocation.errDeletePlace);
  }

  private fail(message: string): void {
    this.statusKind.set('error');
    this.status.set(message);
  }

  /** Server text first, the Flutter fallback string when the server said nothing. */
  private show(message: string | null, fallback: LocaleKey): void {
    this.error.set(resolveMessage(message || this.i18n.t(fallback), this.i18n));
  }
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
