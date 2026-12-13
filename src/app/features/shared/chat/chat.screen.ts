import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { QIcon } from '../../../ui/icon';
import { QChatComposer } from './chat-composer';
import { QChatThread } from './chat-thread';
import { ChatMessage } from './data/chat.models';
import { ChatStore } from './data/chat.store';

/**
 * `family/messages` for the parent app and `child/messages` for the child app —
 * one screen, because the store reads the path that matches the session.
 * Neither Flutter client ever shipped this screen, so the thread shape is the
 * one the web proposes and the backend confirms.
 */
@Component({
  selector: 'q-chat-screen',
  imports: [TranslatePipe, QIcon, QChatThread, QChatComposer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="q-page q-stack">
      <header class="head">
        <div>
          <h1>{{ LocaleKeys.chat.title | q }}</h1>
          <p class="q-muted">{{ LocaleKeys.chat.subtitle | q }}</p>
        </div>
        <button
          type="button"
          class="q-btn q-btn--ghost refresh"
          [disabled]="store.loading()"
          (click)="store.refresh()"
        >
          <q-icon name="refresh" [size]="16" />
          <span>{{ LocaleKeys.common.retry | q }}</span>
        </button>
      </header>

      @if (store.error(); as message) {
        <p class="q-banner q-banner--error">{{ message }}</p>
      }

      <div class="q-card thread-card">
        <q-chat-thread
          [messages]="store.messages()"
          [loading]="store.loading()"
          [isMine]="isMine"
          [senderLabel]="senderLabel"
        />
      </div>

      <q-chat-composer [busy]="store.sending()" (sent)="send($event)" />
    </main>
  `,
  styles: [
    `
      .head {
        display: flex;
        align-items: flex-start;
        gap: var(--q-space-2);
      }
      .head div {
        flex: 1;
        min-width: 0;
      }
      .head h1 {
        margin: 0;
        font-size: var(--q-size-2xl);
        font-weight: 900;
      }
      .head p {
        margin: 4px 0 0;
      }
      .refresh {
        flex: none;
        inline-size: fit-content;
        min-height: 36px;
      }
      .thread-card {
        padding: 0;
        overflow: hidden;
      }
    `,
  ],
})
export default class ChatScreen implements OnInit {
  protected readonly LocaleKeys = LocaleKeys;
  private readonly store = inject(ChatStore);
  private readonly destroyRef = inject(DestroyRef);

  /** Stable references, so the thread does not rebuild its rows on every tick. */
  protected readonly isMine = (message: ChatMessage): boolean => this.store.isMine(message);
  protected readonly senderLabel = (message: ChatMessage): string =>
    this.store.senderLabel(message);

  async ngOnInit(): Promise<void> {
    await this.store.load();
    // S-24: polling every 20s only while the chat screen is open.
    const timer = setInterval(() => void this.store.silentRefresh(), 20_000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  /** The composer already cleared the draft; a refused send only shows the error. */
  protected async send(text: string): Promise<void> {
    await this.store.send(text);
  }
}
