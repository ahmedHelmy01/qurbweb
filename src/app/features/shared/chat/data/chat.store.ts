import { Injectable, inject, signal } from '@angular/core';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { LocaleKey, LocaleKeys } from '../../../../core/i18n/locale-keys';
import { resolveMessage } from '../../../../core/network/error-mapper';
import { SessionStore } from '../../../../core/session/session-store';
import { ChatMessage } from './chat.models';
import { ChatRepository } from './chat.repository';

/**
 * The thread the screen shows. The child and the parent read different paths, so
 * the store follows the active session rather than a parameter from the route —
 * one instance, one role at a time, exactly like the two Flutter apps.
 */
@Injectable({ providedIn: 'root' })
export class ChatStore {
  private readonly repository = inject(ChatRepository);
  private readonly session = inject(SessionStore);
  private readonly i18n = inject(I18nService);

  readonly messages = signal<readonly ChatMessage[]>([]);
  readonly loading = signal(false);
  readonly sending = signal(false);
  readonly error = signal<string | null>(null);

  private loaded: Promise<void> | null = null;

  /** A visit reads the thread once; `refresh` is the pull and the retry button. */
  load(force = false): Promise<void> {
    if (!force && this.loaded) return this.loaded;
    this.loaded = this.fetch();
    return this.loaded;
  }

  refresh(): Promise<void> {
    this.loaded = this.fetch();
    return this.loaded;
  }

  /** Background 15–30s polling (`S-24`): updates thread without flashing loader. */
  async silentRefresh(): Promise<void> {
    const result = await this.repository.load();
    if (result.ok) this.messages.set(result.data);
  }

  /** `true` when the server took the message; the row it echoes lands at once. */
  async send(text: string): Promise<boolean> {
    const body = text.trim();
    if (body === '' || this.sending()) return false;

    this.sending.set(true);
    this.error.set(null);
    const result = await this.repository.send(body);
    this.sending.set(false);

    if (!result.ok) {
      this.fail(result.error.message, LocaleKeys.chat.sendError);
      return false;
    }
    this.append(result.data);
    return true;
  }

  /** Own messages are the ones the session's own id says; the role is the backup. */
  isMine(message: ChatMessage): boolean {
    const me = this.session.userId();
    if (message.senderId) return me !== null && message.senderId === me;
    const role = this.session.role();
    return role !== null && message.senderRole === role;
  }

  /**
   * The name a bubble wears — own messages never repeat it, a child's does.
   * The live rows carry `from_name`, so the parent reads exactly which child
   * wrote; a nameless row falls back to the sender's role.
   */
  senderLabel(message: ChatMessage): string {
    if (this.isMine(message)) return this.i18n.t(LocaleKeys.chat.you);
    if (message.senderName !== '') return message.senderName;
    if (message.senderRole === 'child') return this.i18n.t(LocaleKeys.account.roleChild);
    if (message.senderRole === 'parent') return this.i18n.t(LocaleKeys.account.roleParent);
    return '';
  }

  private async fetch(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const result = await this.repository.load();
    if (result.ok) this.messages.set(result.data);
    else this.fail(result.error.message, LocaleKeys.chat.loadError);
    this.loading.set(false);
  }

  /** An echo the parser could not read still has to show, so the thread re-reads. */
  private append(echo: ChatMessage | null): void {
    if (!echo) {
      this.loaded = this.fetch();
      return;
    }
    // A bare echo carries no sender; without stamping it the bubble would land
    // on the other side of the thread until the next read.
    const own: ChatMessage =
      echo.senderId || echo.senderRole
        ? echo
        : {
            ...echo,
            senderRole: this.session.role() ?? 'parent',
            senderId: this.session.userId() ?? '',
          };
    this.messages.update((list) => [
      ...list.filter((m) => !own.id || m.id !== own.id),
      own,
    ]);
  }

  private fail(message: string | null, fallback: LocaleKey): void {
    this.error.set(resolveMessage(message || this.i18n.t(fallback), this.i18n));
  }
}
