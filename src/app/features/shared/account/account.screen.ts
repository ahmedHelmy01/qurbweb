import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { QBackBar } from '../../../ui/back-bar';
import { QButton } from '../../../ui/button';
import { QErrorBox } from '../../../ui/error-box';
import { QLanguageSwitch } from '../../../ui/language-switch';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { resolveMessage } from '../../../core/network/error-mapper';
import { QurbRole, QurbIdentity } from '../../../core/session/qurb-session';
import { SessionStore } from '../../../core/session/session-store';
import { AuthStore } from '../../auth/auth.store';
import { AccountRepository } from './data/account.repository';
import { QProfileEditCard } from './profile-edit-card';

/**
 * P1 landing screen for both flavors: it shows what the backend really returned
 * from `GET /me` / `GET /child/profile`. P2 replaces it with the role shells.
 */
@Component({
  selector: 'q-account-screen',
  imports: [TranslatePipe, QBackBar, QButton, QErrorBox, QLanguageSwitch, QProfileEditCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <q-back-bar [backHref]="role === 'child' ? '/child' : '/parent'" />

    <main class="q-page">
      <header class="head">
        <div>
          <h1>{{ 'account.title' | q }}</h1>
          <p class="q-muted">{{ 'account.subtitle' | q }}</p>
        </div>
        <q-language-switch />
      </header>

      <div class="q-card who">
        <span class="avatar" aria-hidden="true">{{ identity()?.avatarEmoji ?? '👤' }}</span>
        <div class="lines">
          <strong>{{ identity()?.name ?? '—' }}</strong>
          <span class="q-muted">{{ identity()?.email ?? '—' }}</span>
          <span class="q-chip">
            {{ (role === 'child' ? 'account.role_child' : 'account.role_parent') | q }}
          </span>
        </div>
      </div>

      <dl class="q-card rows">
        <div class="row">
          <dt>{{ 'account.phone' | q }}</dt>
          <dd>{{ identity()?.phone ?? '—' }}</dd>
        </div>
        <div class="row">
          <dt>{{ 'account.timezone' | q }}</dt>
          <dd>{{ identity()?.timezone ?? '—' }}</dd>
        </div>
        @if (deviceId(); as device) {
          <div class="row">
            <dt>{{ 'account.device_id' | q }}</dt>
            <dd class="mono">{{ device }}</dd>
          </div>
        }
        <div class="row">
          <dt>{{ 'account.health' | q }}</dt>
          <dd>{{ (online() ? 'account.health_ok' : 'account.health_down') | q }}</dd>
        </div>
      </dl>

      @if (role === 'parent') {
        <q-profile-edit-card [identity]="identity()" (saved)="applySaved($event)" />
      }

      @if (error(); as message) {
        <q-error-box [text]="message" />
      }

      <div class="actions">
        <q-button variant="outline" [loading]="busy()" (pressed)="reload()">
          {{ 'common.retry' | q }}
        </q-button>
        <q-button variant="ghost" (pressed)="logout()">
          {{ 'common.logout' | q }}
        </q-button>
      </div>
    </main>
  `,
  styles: [
    `
      .head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-block-end: 18px;
      }
      .head h1 {
        font-size: var(--q-size-xl);
        font-weight: 900;
      }
      .who {
        display: flex;
        align-items: center;
        gap: 14px;
        margin-block-end: 14px;
      }
      .avatar {
        display: grid;
        place-items: center;
        inline-size: 58px;
        block-size: 58px;
        border-radius: 50%;
        background: var(--q-primary-light);
        font-size: 28px;
      }
      .lines {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .rows .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding-block: 10px;
        border-block-end: 1px solid color-mix(in srgb, var(--q-border) 60%, transparent);
      }
      .rows .row:last-child {
        border-block-end: none;
      }
      .rows dt {
        color: var(--q-text-secondary);
        font-size: var(--q-size-sm);
      }
      .rows dd {
        font-weight: 700;
        margin: 0;
      }
      q-profile-edit-card {
        display: block;
        margin-block-start: 14px;
      }
      .mono {
        font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
        font-size: var(--q-size-xs);
        word-break: break-all;
      }
      .actions {
        display: flex;
        gap: 12px;
        margin-block-start: 20px;
      }
      .actions q-button {
        flex: 1;
      }
    `,
  ],
})
export default class AccountScreen implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthStore);
  private readonly accounts = inject(AccountRepository);
  private readonly sessions = inject(SessionStore);
  private readonly i18n = inject(I18nService);

  protected readonly role: QurbRole = this.route.snapshot.data['role'] ?? 'parent';

  protected readonly identity = signal<QurbIdentity>({});
  protected readonly deviceId = signal<string | null>(null);
  protected readonly online = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.reload();
  }

  protected async reload(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    const [result, health] = await Promise.all([
      this.accounts.loadIdentity(this.role),
      this.accounts.health(),
    ]);
    if (result.ok) this.identity.set(result.data);
    else this.error.set(resolveMessage(result.error.message, this.i18n));
    this.online.set(health);
    this.deviceId.set(this.sessions.readDeviceId(this.role));
    this.busy.set(false);
  }

  /** The hero and the rows read from this signal, so a save repaints both. */
  protected applySaved(person: QurbIdentity): void {
    this.identity.set(person);
  }

  protected async logout(): Promise<void> {
    if (!confirm(this.i18n.t('account.logout_confirm'))) return;
    await this.auth.logout('common.logging_out');
    await this.router.navigate([this.role === 'child' ? '/child/login' : '/parent/login']);
  }
}
