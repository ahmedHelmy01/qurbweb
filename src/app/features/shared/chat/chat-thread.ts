import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocaleKeys } from '../../../core/i18n/locale-keys';
import { timeAgo } from '../../../core/i18n/time-ago';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ChatMessage } from './data/chat.models';

/** One bubble, already told from the signed-in side so the template stays dumb. */
interface Bubble {
  readonly id: string;
  readonly text: string;
  readonly when: string;
  readonly who: string;
  readonly mine: boolean;
  /** Only the first bubble of a run of messages from the same sender is named. */
  readonly showWho: boolean;
}

/**
 * The thread itself — `family/messages` for a parent, `child/messages` for the
 * child. Nothing here invents a read receipt: a bubble shows the sender the
 * server named and the timestamp the server sent, or neither.
 */
@Component({
  selector: 'q-chat-thread',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #scroller class="scroller">
      @if (loading()) {
        <div class="q-skeleton" aria-hidden="true"></div>
      } @else if (bubbles().length === 0) {
        <p class="q-empty">{{ LocaleKeys.chat.empty | q }}</p>
      } @else {
        <ul class="thread">
          @for (bubble of bubbles(); track bubble.id || $index) {
            <li class="turn" [class.turn--mine]="bubble.mine">
              @if (bubble.showWho) {
                <span class="who">{{ bubble.who }}</span>
              }
              <p class="bubble">{{ bubble.text }}</p>
              <span class="when">{{ bubble.when }}</span>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .scroller {
        overflow-y: auto;
        max-block-size: min(58dvh, 520px);
        min-block-size: 220px;
        padding: var(--q-space-4);
        display: flex;
        flex-direction: column;
      }
      .q-skeleton {
        block-size: 160px;
      }
      .thread {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--q-space-3);
      }
      .turn {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 3px;
        max-inline-size: 78%;
      }
      .turn--mine {
        align-self: flex-end;
        align-items: flex-end;
      }
      .who {
        font-size: var(--q-size-xs);
        font-weight: 800;
        color: var(--q-text-secondary);
      }
      .bubble {
        margin: 0;
        padding: 10px 14px;
        border-radius: 18px;
        background: var(--q-surface);
        border: 1px solid var(--q-border);
        color: var(--q-text);
        font-size: var(--q-size-sm);
        line-height: 1.6;
        /* a long note from the server must wrap, not widen the page */
        overflow-wrap: anywhere;
      }
      .turn--mine .bubble {
        background: var(--q-primary);
        border-color: var(--q-primary);
        color: #fff;
      }
      .when {
        font-size: var(--q-size-xs);
        color: var(--q-text-hint);
        font-variant-numeric: tabular-nums;
      }
    `,
  ],
})
export class QChatThread {
  protected readonly LocaleKeys = LocaleKeys;
  private readonly i18n = inject(I18nService);
  private readonly injector = inject(Injector);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  readonly messages = input<readonly ChatMessage[]>([]);
  readonly loading = input(false);
  readonly isMine = input<(message: ChatMessage) => boolean>(() => false);
  readonly senderLabel = input<(message: ChatMessage) => string>(() => '');

  private previousCount = 0;
  private previousLastId: string | null = null;

  constructor() {
    effect(() => {
      const items = this.bubbles();
      const count = items.length;
      const last = count > 0 ? items[count - 1] : null;
      const lastId = last ? `${last.id}-${last.text}` : null;

      if (count === 0) {
        this.previousCount = 0;
        this.previousLastId = null;
        return;
      }

      const wasEmpty = this.previousCount === 0;
      const hasNewTail = wasEmpty || lastId !== this.previousLastId || count > this.previousCount;
      this.previousCount = count;
      this.previousLastId = lastId;

      if (!hasNewTail) return;

      const el = this.scroller()?.nativeElement;
      const nearBottom = el ? el.scrollHeight - el.scrollTop - el.clientHeight <= 120 : true;
      if (wasEmpty || last?.mine || nearBottom) {
        afterNextRender(() => this.scrollToBottom(), { injector: this.injector });
      }
    });
  }

  private scrollToBottom(): void {
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }

  protected readonly bubbles = computed<Bubble[]>(() => {
    const label = this.senderLabel();
    const mine = this.isMine();
    let previous: string | null = null;
    return this.messages().map((message) => {
      const own = mine(message);
      const who = label(message);
      // Runs are grouped by the sender, not by the role: two children writing
      // back to back each keep their own name on the first bubble.
      const senderKey = message.senderId || message.senderName || message.senderRole;
      const showWho = previous === null || previous !== senderKey;
      previous = senderKey;
      return {
        id: message.id || `${message.createdAt}-${message.text.slice(0, 8)}`,
        text: message.text,
        when: timeAgo(message.createdAt, this.i18n),
        who,
        mine: own,
        showWho: !own && who !== '' && showWho,
      };
    });
  });
}
