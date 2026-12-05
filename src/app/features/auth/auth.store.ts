import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthRepository } from './data/auth.repository';
import { QurbRole, QurbSession } from '../../core/session/qurb-session';
import { SessionStore } from '../../core/session/session-store';
import { I18nService } from '../../core/i18n/i18n.service';
import { firstFieldMessages, resolveMessage } from '../../core/network/error-mapper';
import { ApiException, ApiErrorType } from '../../core/network/api-exception';
import { ApiResult } from '../../core/network/api-result';
import { LocaleKey } from '../../core/i18n/locale-keys';

/** Where a signed-in user belongs — both flavors land in their own tab shell. */
export const homeForRole = (role: QurbRole | null): string =>
  role === 'child' ? '/child' : '/parent';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly repository = inject(AuthRepository);
  private readonly sessions = inject(SessionStore);
  private readonly i18n = inject(I18nService);

  readonly session = this.sessions.session;
  readonly isAuthenticated = this.sessions.isAuthenticated;
  readonly role = computed<QurbRole | null>(() => this.session()?.role ?? null);

  readonly busy = signal(false);
  readonly message = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string>>({});

  async login(email: string, password: string): Promise<QurbSession | null> {
    return this.submit(() => this.repository.parentLogin(email, password));
  }

  async register(name: string, email: string, password: string): Promise<QurbSession | null> {
    return this.submit(() => this.repository.parentRegister(name, email, password));
  }

  async joinAsSecondParent(
    inviteCode: string,
    name: string,
    email: string,
    password: string,
  ): Promise<QurbSession | null> {
    return this.submit(() =>
      this.repository.joinAsSecondParent(inviteCode, name, email, password),
    );
  }

  async linkChildDevice(inviteCode: string): Promise<QurbSession | null> {
    return this.submit(() => this.repository.linkChildDevice(inviteCode));
  }

  /** `fallback` is the flow's own copy, used when the server said nothing. */
  async logout(fallback?: LocaleKey): Promise<void> {
    this.busy.set(true);
    try {
      await this.repository.logout();
    } catch (error) {
      this.showMessage(this.exceptionFrom(error), fallback);
    } finally {
      // The session is already cleared locally; the route guard does the moving.
      this.busy.set(false);
    }
  }

  clearMessage(): void {
    this.message.set(null);
    this.fieldErrors.set({});
  }

  private async submit(action: () => Promise<ApiResult<QurbSession>>): Promise<QurbSession | null> {
    this.clearMessage();
    this.busy.set(true);
    try {
      const result = await action();
      if (result.ok) return result.data;
      this.applyFailure(result.error);
      return null;
    } finally {
      this.busy.set(false);
    }
  }

  private applyFailure(error: ApiException): void {
    this.showMessage(error);
    this.fieldErrors.set(firstFieldMessages(error.fieldErrors));
  }

  private showMessage(error: ApiException, fallback?: LocaleKey): void {
    const text = error.message || fallback || '';
    this.message.set(text ? resolveMessage(text, this.i18n) : null);
  }

  private exceptionFrom(error: unknown): ApiException {
    if (error instanceof ApiException) return error;
    return new ApiException({
      message: error instanceof Error ? error.message : '',
      type: ApiErrorType.network,
    });
  }
}
