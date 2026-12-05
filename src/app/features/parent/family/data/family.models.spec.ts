import { parseInvite, parseTimezone } from './family.models';

/** The readers have to survive whichever shape the family paths finally answer. */
describe('family payload readers', () => {
  it('reads the zone from an object, a wrapped string and a bare string', () => {
    expect(parseTimezone({ data: { timezone: 'Africa/Cairo' } })).toBe('Africa/Cairo');
    expect(parseTimezone({ time_zone: 'Asia/Riyadh' })).toBe('Asia/Riyadh');
    expect(parseTimezone({ data: 'Europe/Istanbul' })).toBe('Europe/Istanbul');
    expect(parseTimezone('Africa/Cairo')).toBe('Africa/Cairo');
    expect(parseTimezone({})).toBe('');
    expect(parseTimezone(null)).toBe('');
  });

  it('reads an invite from a list, a wrapper and a flat row', () => {
    const list = { data: { invites: [{ code: 'CO-1', email: 'a@b.test' }] } };
    expect(parseInvite(list)?.code).toBe('CO-1');
    expect(parseInvite(list)?.email).toBe('a@b.test');

    expect(
      parseInvite({ data: { invite: { invite_code: 'CO-2', status: 'pending' } } })?.code,
    ).toBe('CO-2');
    expect(parseInvite({ token: 'CO-3', valid_until: '2026-12-01' })?.expiresAt).toBe('2026-12-01');
  });

  it('has no invite to show when the row carries no code', () => {
    expect(parseInvite({ data: { invite: null } })).toBeNull();
    expect(parseInvite({ data: { invites: [] } })).toBeNull();
    expect(parseInvite({ data: { message: 'اتلغت' } })).toBeNull();
    expect(parseInvite({})).toBeNull();
    expect(parseInvite(null)).toBeNull();
  });

  it('leaves optional fields absent rather than inventing them', () => {
    const invite = parseInvite({ data: { invite: { code: 'CO-9' } } });
    expect(invite).toEqual({ code: 'CO-9', email: null, expiresAt: null, status: null });
  });
});
