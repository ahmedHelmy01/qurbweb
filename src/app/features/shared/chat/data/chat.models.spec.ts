import { parseChatMessages, parseSentMessage } from './chat.models';

/**
 * The thread readers. The route is live behind auth and its body has never been
 * seen, so every shape `api/v1` is known to answer — wrapped, bare, or aliased —
 * has to land on the same rows, and a row with no text has to disappear.
 */
describe('chat message parsers', () => {
  it('reads the wrapped shape the proposed contract answers with', () => {
    expect(
      parseChatMessages({
        data: {
          messages: [
            {
              id: 'm-1',
              message: 'وصلت',
              sender_role: 'child',
              sender_name: 'يوسف',
              created_at: '2026-11-05T10:00:00+02:00',
            },
          ],
        },
      }),
    ).toEqual([
      {
        id: 'm-1',
        text: 'وصلت',
        senderRole: 'child',
        senderId: '',
        senderName: 'يوسف',
        createdAt: '2026-11-05T10:00:00+02:00',
      },
    ]);
  });

  it('reads a bare list and the aliases the other services use', () => {
    expect(parseChatMessages([{ message: 'تمام', sender_role: 'parent' }])).toHaveLength(1);

    const rows = parseChatMessages({
      data: { messages: [{ body: 'وصلت', from: 'child', name: 'يوسف', sent_at: null }] },
    });
    expect(rows[0]).toEqual({
      id: '',
      text: 'وصلت',
      senderRole: 'child',
      senderId: '',
      senderName: 'يوسف',
      createdAt: '',
    });
  });

  it('keeps the sender id so the parent can name the child', () => {
    const [row] = parseChatMessages([
      { id: 5, body: 'خلصت الواجب', from_user_id: 8, child_name: 'عمر' },
    ]);
    expect(row.senderId).toBe('8');
    expect(row.senderName).toBe('عمر');
    // A row with no role must not be guessed as the reader's own.
    expect(row.senderRole).toBe('');
  });

  it('drops a row the server sent with no text, and an empty answer', () => {
    expect(parseChatMessages({ data: { messages: [{ message: '   ' }] } })).toHaveLength(0);
    expect(parseChatMessages({ data: null })).toHaveLength(0);
    expect(parseChatMessages(null)).toHaveLength(0);
  });

  it('sorts newest-first server rows chronologically so the newest sits at the bottom', () => {
    const rows = parseChatMessages({
      messages: [
        { id: 12, body: 'الأحدث', created_at: '2026-12-13T10:05:00Z' },
        { id: 10, body: 'الأقدم', created_at: '2026-12-13T10:00:00Z' },
        { id: 11, body: 'الأوسط', created_at: '2026-12-13T10:02:00Z' },
      ],
    });
    expect(rows.map((m) => m.text)).toEqual(['الأقدم', 'الأوسط', 'الأحدث']);
  });

  it('breaks timestamp ties by numeric id ascending', () => {
    const rows = parseChatMessages([
      { id: 20, body: 'ثاني', created_at: '2026-12-13T10:00:00Z' },
      { id: 19, body: 'أول', created_at: '2026-12-13T10:00:00Z' },
    ]);
    expect(rows.map((m) => m.text)).toEqual(['أول', 'ثاني']);
  });

  it('reads the echoed row and answers null when the POST carries nothing', () => {
    expect(parseSentMessage({ data: { message: { message: 'تم' } } })?.text).toBe('تم');
    expect(parseSentMessage({ message: 'تم' })?.text).toBe('تم');
    // The live route answers `{ family_message: {…} }`.
    expect(parseSentMessage({ family_message: { id: 1, body: 'وصلت' } })?.text).toBe('وصلت');
    expect(parseSentMessage({})).toBeNull();
    expect(parseSentMessage({ data: { id: 4 } })).toBeNull();
  });
});
