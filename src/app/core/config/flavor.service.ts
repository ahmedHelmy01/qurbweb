import { Injectable } from '@angular/core';
import { QurbFlavor } from './qurb-config';

const META_COLOR: Record<QurbFlavor, string> = {
  parent: '#1F4E8C',
  child: '#0D9488',
};

/**
 * The Flutter app ships two APKs, each with its own `config_*.json`. On the web
 * one build serves both, so the route tree decides which palette is active by
 * flipping `data-flavor` on `<html>` — every token then swaps with it.
 */
@Injectable({ providedIn: 'root' })
export class FlavorService {
  private current: QurbFlavor | null = null;

  apply(flavor: QurbFlavor): void {
    if (flavor === this.current) return;
    this.current = flavor;
    const root = document.documentElement;
    root.dataset['flavor'] = flavor;

    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = META_COLOR[flavor];
  }

  /** Persisted so a reload of `/child/...` never paints a blue frame first. */
  remember(flavor: QurbFlavor): void {
    localStorage.setItem('qurb.flavor', flavor);
    this.apply(flavor);
  }

  restore(): QurbFlavor {
    const saved = localStorage.getItem('qurb.flavor');
    const flavor: QurbFlavor = saved === 'child' ? 'child' : 'parent';
    this.apply(flavor);
    return flavor;
  }
}
