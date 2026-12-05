import { Routes } from '@angular/router';
import { authGuard, entryGuard, flavorGuard, guestGuard } from './features/auth/auth.guard';

/**
 * Two route trees, one per flavor — the web stand-in for the two Flutter apps.
 * `flavorGuard` paints the matching Qurb palette before the screen appears, so
 * `/child/*` is teal and `/parent/*` is blue with no flash between them.
 */
export const routes: Routes = [
  {
    path: 'parent',
    data: { flavor: 'parent' },
    canActivate: [flavorGuard],
    children: [
      {
        path: '',
        data: { role: 'parent' },
        canActivate: [authGuard],
        loadComponent: () => import('./features/parent/shell/parent.shell'),
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () => import('./features/parent/home/home.screen'),
          },
          {
            path: 'locations',
            loadComponent: () => import('./features/parent/locations/locations.screen'),
          },
          {
            path: 'checklist',
            loadComponent: () => import('./features/parent/checklist/checklist.screen'),
          },
          {
            path: 'reports',
            loadComponent: () => import('./features/parent/reports/reports.screen'),
          },
          {
            path: 'hifz',
            loadComponent: () => import('./features/parent/hifz/hifz.screen'),
          },
          {
            path: 'sessions',
            loadComponent: () => import('./features/parent/sessions/sessions.screen'),
          },
          {
            path: 'wallet',
            loadComponent: () => import('./features/parent/wallet/wallet.screen'),
          },
          {
            path: 'rewards',
            loadComponent: () => import('./features/parent/rewards/rewards.screen'),
          },
          {
            path: 'children',
            loadComponent: () => import('./features/parent/children/children.screen'),
          },
          {
            path: 'chat',
            loadComponent: () => import('./features/shared/chat/chat.screen'),
          },
          {
            path: 'notifications',
            loadComponent: () => import('./features/parent/notifications/notifications.screen'),
          },
          {
            path: 'settings',
            loadComponent: () => import('./features/parent/settings/settings.screen'),
          },
        ],
      },
      {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/parent/auth/login.screen'),
      },
      {
        path: 'register',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/parent/auth/register.screen'),
      },
      {
        path: 'join',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/parent/auth/join-second-parent.screen'),
      },
      {
        path: 'account',
        data: { role: 'parent' },
        canActivate: [authGuard],
        loadComponent: () => import('./features/shared/account/account.screen'),
      },
      {
        path: 'security',
        data: { role: 'parent' },
        canActivate: [authGuard],
        loadComponent: () => import('./features/shared/security/security.screen'),
      },
      {
        path: 'family',
        data: { role: 'parent' },
        canActivate: [authGuard],
        loadComponent: () => import('./features/parent/family/family.screen'),
      },
      {
        path: 'help',
        data: { role: 'parent' },
        canActivate: [authGuard],
        loadComponent: () => import('./features/shared/support/help-support.screen'),
      },
    ],
  },
  {
    path: 'child',
    data: { flavor: 'child' },
    canActivate: [flavorGuard],
    children: [
      {
        path: '',
        data: { role: 'child' },
        canActivate: [authGuard],
        loadComponent: () => import('./features/child/shell/child.shell'),
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () => import('./features/child/today/today.screen'),
          },
          {
            path: 'location',
            loadComponent: () => import('./features/child/location/location.screen'),
          },
          {
            path: 'hifz',
            data: { kind: 'hifz' },
            loadComponent: () => import('./features/child/progress/progress.screen'),
          },
          {
            path: 'study',
            data: { kind: 'study' },
            loadComponent: () => import('./features/child/progress/progress.screen'),
          },
          {
            path: 'sport',
            data: { kind: 'sport' },
            loadComponent: () => import('./features/child/progress/progress.screen'),
          },
          {
            path: 'allowance',
            loadComponent: () => import('./features/child/allowance/allowance.screen'),
          },
          {
            path: 'achievements',
            loadComponent: () => import('./features/child/achievements/achievements.screen'),
          },
          {
            path: 'chat',
            loadComponent: () => import('./features/shared/chat/chat.screen'),
          },
          {
            path: 'notifications',
            loadComponent: () => import('./features/child/notifications/notifications.screen'),
          },
          {
            path: 'settings',
            loadComponent: () => import('./features/child/settings/settings.screen'),
          },
        ],
      },
      {
        path: 'home-address',
        data: { role: 'child' },
        canActivate: [authGuard],
        loadComponent: () => import('./features/child/settings/home-address.screen'),
      },
      {
        // The app pushes this screen from the child's settings, so it is a page
        // outside the shell with its own back path.
        path: 'future',
        data: { role: 'child' },
        canActivate: [authGuard],
        loadComponent: () => import('./features/child/future/future.screen'),
      },
      {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/child/auth/child-login.screen'),
      },
      {
        path: 'account',
        data: { role: 'child' },
        canActivate: [authGuard],
        loadComponent: () => import('./features/shared/account/account.screen'),
      },
    ],
  },
  { path: '', pathMatch: 'full', canActivate: [entryGuard], children: [] },
  { path: '**', loadComponent: () => import('./features/shared/not-found/not-found.screen') },
];
