import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { QOfflineOverlay } from './core/network/offline-overlay';
import { QMockFallbackBanner } from './core/mock/mock-fallback-banner';
import { QToastOutlet } from './ui/toast-outlet';

/**
 * The shell is only an outlet: every page owns its own layout, exactly like the
 * Flutter widgets do under `MaterialApp` (the auth screens are full-bleed
 * gradient pages, the shells bring their own nav). The offline banner is the
 * one global overlay, like `NetworkListener` on mobile — it covers every
 * route, auth included, and hides itself when the network returns.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, QOfflineOverlay, QMockFallbackBanner, QToastOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
