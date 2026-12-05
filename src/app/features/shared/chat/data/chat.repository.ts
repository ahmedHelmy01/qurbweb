import { Injectable, inject } from '@angular/core';
import { LocaleKeys } from '../../../../core/i18n/locale-keys';
import { callApi } from '../../../../core/network/call-api';
import { ChatRemote } from './chat.remote';
import { parseChatMessages, parseSentMessage } from './chat.models';

/** `chat/*` — the thread read and the one-field write, with the web's own copy. */
@Injectable({ providedIn: 'root' })
export class ChatRepository {
  private readonly remote = inject(ChatRemote);

  load() {
    return callApi(this.remote.thread(), parseChatMessages, LocaleKeys.chat.loadError);
  }

  /** The echo is `null` when the server answers an empty body; the store then re-reads. */
  send(text: string) {
    return callApi(this.remote.send(text), parseSentMessage, LocaleKeys.chat.sendError);
  }
}
