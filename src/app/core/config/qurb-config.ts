import { InjectionToken } from '@angular/core';

export type QurbFlavor = 'parent' | 'child';

export interface QurbConfig {
  /** Which client this build behaves as; drives theme + landing route. */
  flavor: QurbFlavor;
  /** Real Qurb backend (same base URL as assets/qurb/config/*.json). */
  baseUrl: string;
}

export const QURB_CONFIG = new InjectionToken<QurbConfig>('QURB_CONFIG');

export const defaultQurbConfig: QurbConfig = {
  flavor: 'parent',
  /** Real Qurb backend (same base URL as assets/qurb/config/*.json). */
  baseUrl: 'https://qurb.gt4it.com',
};

/**
 * The dev server answers on localhost, so requests go to `/api` and
 * `proxy.conf.json` forwards them — no browser CORS and no AV SSL interception.
 * Every other origin, unit tests included, uses the absolute backend.
 */
const onDevServer = (): boolean =>
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const resolveQurbConfig = (): QurbConfig =>
  onDevServer() ? { ...defaultQurbConfig, baseUrl: '' } : defaultQurbConfig;
