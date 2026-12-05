import {
  ApplicationConfig,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  inject,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { QURB_CONFIG, resolveQurbConfig } from './core/config/qurb-config';
import { FlavorService } from './core/config/flavor.service';
import { I18nService } from './core/i18n/i18n.service';
import { authInterceptor } from './core/network/interceptors/auth.interceptor';
import { expiredSessionInterceptor } from './core/network/interceptors/expired-session.interceptor';
import { mockMissingEndpointsInterceptor } from './core/mock/mock-missing.interceptor';
import { SessionStore } from './core/session/session-store';

const qurbConfig = resolveQurbConfig();

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: QURB_CONFIG, useValue: qurbConfig },
    provideHttpClient(
      withInterceptors([
        authInterceptor,
        expiredSessionInterceptor,
        // The full local backend is no longer wired: every call is real. This
        // one only answers the routes the live server still 404s, and only
        // after the real request has failed.
        ...(qurbConfig.mockMissingEndpoints ? [mockMissingEndpointsInterceptor] : []),
      ]),
    ),
    // First paint must already be Arabic/RTL and flavored, or the very frame
    // the user sees is the wrong theme.
    provideAppInitializer(() => {
      inject(I18nService).syncDocument();
      inject(FlavorService).restore();
      // A token minted by the old local backend cannot open a live account.
      inject(SessionStore).dropMockSession();
    }),
  ],
};
