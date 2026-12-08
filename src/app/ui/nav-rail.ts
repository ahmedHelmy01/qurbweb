import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { I18nService } from '../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../core/i18n/locale-keys';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { QBrandMark } from './brand-mark';
import { QIcon } from './icon';

export interface QRailItem {
  /** Route under the shell; `.` is the default stop. */
  readonly path: string;
  /** A Material glyph from `ui/icon`; it also picks the badge's hue. */
  readonly icon: string;
  readonly label: LocaleKey;
  /** The deck section this stop belongs to. */
  readonly group: LocaleKey;
}

interface RailGroup {
  readonly title: LocaleKey;
  readonly stops: readonly QRailItem[];
}

/** The badge gradient behind each glyph, keyed by the icon the stop wears. */
const TONES: Readonly<Record<string, readonly [string, string]>> = {
  home: ['#2563eb', '#60a5fa'],
  location: ['#e11d48', '#fb7185'],
  'check-circle': ['#059669', '#34d399'],
  chart: ['#7c3aed', '#a78bfa'],
  book: ['#0d9488', '#2dd4bf'],
  'menu-book': ['#0d9488', '#2dd4bf'],
  timer: ['#ea580c', '#fb923c'],
  wallet: ['#4d7c0f', '#84cc16'],
  gift: ['#db2777', '#f472b6'],
  people: ['#0284c7', '#38bdf8'],
  chat: ['#9333ea', '#c084fc'],
  school: ['#4f46e5', '#818cf8'],
  sport: ['#c026d3', '#e879f9'],
  trophy: ['#b45309', '#fbbf24'],
  notifications: ['#d97706', '#fbbf24'],
  settings: ['#475569', '#94a3b8'],
};
const NEUTRAL_TONE = ['#475569', '#94a3b8'] as const;

const COLLAPSED_KEY = 'qurb.rail_collapsed';

/** Flutter's screen titles carry the emoji their Dart screen wears; the deck's glyph replaces it. */
const GLYPH_TAIL = /[\s\p{Extended_Pictographic}\uFE0F\u200D]+$/u;

function normalize(text: string): string {
  return text.replace(GLYPH_TAIL, '').trim().toLowerCase();
}

/**
 * The web stand-in for the Flutter bottom nav — a **deck of tiles**, not a stack
 * of rows: every destination is a square in a two-column grid, and the grids are
 * gathered under the sections the role actually thinks in («المتابعة»,
 * «العيلة والتقدّم», «حسابي»). The panel floats off the viewport edge, the active
 * tile is the only one painted with the flavor gradient, and the finder filters
 * the deck by the screen's own translated name. Collapsing folds it into an
 * 84px icon spine (remembered in localStorage); under 820px the same tiles lie
 * down into a scrolling dock where only the active one keeps its label.
 */
@Component({
  selector: 'q-nav-rail',
  imports: [RouterLink, RouterLinkActive, QBrandMark, QIcon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="deck" [class.deck--mini]="collapsed()" [attr.aria-label]="tagline() | q">
      <div class="brand">
        <span class="mark" aria-hidden="true">
          <q-brand-mark [size]="22" />
        </span>
        <span class="name">
          <strong>WESAL</strong>
          <small>{{ tagline() | q }}</small>
        </span>
      </div>

      @if (!collapsed()) {
        <div class="seek">
          <q-icon name="search" [size]="16" />
          <input
            type="search"
            [value]="query()"
            [placeholder]="common.search | q"
            [attr.aria-label]="common.search | q"
            (input)="onQuery($event)"
          />
        </div>
      }

      <div class="groups">
        @for (group of groups(); track group.title) {
          <section class="group">
            <h2 class="group-title">{{ group.title | q }}</h2>
            <ul class="tiles">
              @for (stop of group.stops; track stop.path) {
                <li
                  class="cell"
                  routerLinkActive
                  #on="routerLinkActive"
                  [routerLinkActiveOptions]="{ exact: stop.path === '.' }"
                  [class.cell--on]="on.isActive"
                >
                  <a class="tile" [routerLink]="stop.path" [attr.title]="stop.label | q">
                    <span
                      class="glyph"
                      aria-hidden="true"
                      [style.--tone-a]="tone(stop.icon, 0)"
                      [style.--tone-b]="tone(stop.icon, 1)"
                    >
                      <q-icon [name]="stop.icon" [size]="19" />
                    </span>
                    <span class="tag">{{ plain(stop.label | q) }}</span>
                  </a>
                </li>
              }
            </ul>
          </section>
        } @empty {
          <p class="miss">{{ common.noMatch | q }}</p>
        }
      </div>

      <button type="button" class="fold" [attr.aria-expanded]="!collapsed()" (click)="toggle()">
        <q-icon name="chevron-right" [size]="18" [flipInRtl]="true" />
        <span>{{ (collapsed() ? common.expand : common.collapse) | q }}</span>
      </button>
    </nav>
  `,
  styleUrl: './nav-rail.scss',
})
export class QNavRail {
  readonly stops = input.required<readonly QRailItem[]>();
  readonly tagline = input<LocaleKey>(LocaleKeys.common.appTagline);
  protected readonly common = LocaleKeys.nav;

  protected readonly collapsed = signal(localStorage.getItem(COLLAPSED_KEY) === '1');
  protected readonly query = signal('');

  private readonly i18n = inject(I18nService);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);

  constructor() {
    afterNextRender(() => this.revealActive());
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() =>
        afterNextRender(() => this.revealActive(), { injector: this.injector }),
      );
  }

  /** The phone dock scrolls sideways, so the tile you are on can sit off-screen. */
  private revealActive(): void {
    this.host.nativeElement
      .querySelector('.cell--on')
      ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  /** Sections keep the order the shell declared them in; an empty section is not drawn. */
  protected readonly groups = computed<readonly RailGroup[]>(() => {
    const needle = this.collapsed() ? '' : normalize(this.query());
    const sections = new Map<LocaleKey, QRailItem[]>();
    for (const stop of this.stops()) {
      if (needle && !normalize(this.i18n.t(stop.label)).includes(needle)) continue;
      const bucket = sections.get(stop.group);
      if (bucket) bucket.push(stop);
      else sections.set(stop.group, [stop]);
    }
    return [...sections].map(([title, stops]) => ({ title, stops }));
  });

  protected plain(label: string): string {
    return label.replace(GLYPH_TAIL, '');
  }

  protected tone(icon: string, index: 0 | 1): string {
    return (TONES[icon] ?? NEUTRAL_TONE)[index];
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected toggle(): void {
    const next = !this.collapsed();
    this.collapsed.set(next);
    this.query.set('');
    localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0');
  }
}
