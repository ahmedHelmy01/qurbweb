import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore, homeForRole } from './auth.store';
import { QurbRole } from '../../core/session/qurb-session';
import { FlavorService } from '../../core/config/flavor.service';
import { QurbFlavor } from '../../core/config/qurb-config';

const loginFor = (role: QurbRole | null): string =>
  role === 'child' ? '/child/login' : '/parent/login';

/** Signed-in users never see the credential screens again. */
export const guestGuard: CanActivateFn = (route, state) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  return store.isAuthenticated()
    ? router.parseUrl(homeForRole(store.role()))
    : true;
};

/** Requires any session, and keeps each flavor inside its own route tree. */
export const authGuard: CanActivateFn = (route, state) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (!store.isAuthenticated()) return router.parseUrl(loginFor(store.role()));

  const expected = route.data?.['role'] as QurbRole | undefined;
  if (expected && store.role() !== expected) {
    return router.parseUrl(homeForRole(store.role()));
  }
  return true;
};

/**
 * The web twin of `splash_router.dart`: a session goes to its own home, a
 * visitor gets the login screen of the flavor this browser last used.
 */
export const entryGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (store.isAuthenticated()) return router.parseUrl(homeForRole(store.role()));
  const flavor = inject(FlavorService).restore();
  return router.parseUrl(flavor === 'child' ? '/child/login' : '/parent/login');
};

/**
 * One build serves both flavors, so the route tree sets the palette. It runs
 * before the screen paints, which is why no blue frame flashes on `/child/*`.
 */
export const flavorGuard: CanActivateFn = (route) => {
  const flavor = route.data?.['flavor'] as QurbFlavor | undefined;
  if (flavor) inject(FlavorService).remember(flavor);
  return true;
};
