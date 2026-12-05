import { parseIdentity, parseQurbSession } from './qurb-session';

describe('parseQurbSession', () => {
  it('reads the live login shape', () => {
    const session = parseQurbSession(
      {
        token: 't-1',
        user: {
          id: 42,
          name: 'أحمد',
          email: 'parent@qurb.test',
          phone: '01000000000',
          avatar_emoji: '👨‍👩‍👦',
          timezone: 'Africa/Cairo',
        },
      },
      'parent',
    );

    expect(session).toMatchObject({
      token: 't-1',
      userId: '42',
      role: 'parent',
      name: 'أحمد',
      email: 'parent@qurb.test',
      avatarEmoji: '👨‍👩‍👦',
    });
  });

  it('accepts the wrapped payload and the other token/id spellings', () => {
    const session = parseQurbSession(
      { data: { access_token: 't-2', refresh_token: 'r-2', user: { user_id: 'u-9' } } },
      'child',
    );

    expect(session.token).toBe('t-2');
    expect(session.refreshToken).toBe('r-2');
    expect(session.userId).toBe('u-9');
    expect(session.role).toBe('child');
  });

  it('never throws on a garbage body — it just has no token', () => {
    expect(parseQurbSession(null, 'parent').token).toBe('');
    expect(parseQurbSession([1, 2], 'parent').userId).toBe('');
  });
});

describe('parseIdentity', () => {
  it('prefers the nested user object and unwraps { data }', () => {
    const identity = parseIdentity({
      data: { name: 'ignored', user: { name: 'يوسف', avatar_emoji: '🧒' } },
    });

    expect(identity.name).toBe('يوسف');
    expect(identity.avatarEmoji).toBe('🧒');
  });

  it('falls back to a flat profile payload', () => {
    expect(parseIdentity({ name: 'سلمى', timezone: 'Africa/Cairo' })).toMatchObject({
      name: 'سلمى',
      timezone: 'Africa/Cairo',
    });
  });
});
