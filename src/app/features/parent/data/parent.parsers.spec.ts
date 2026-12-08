import {
  parseChecklist,
  parseChildDetails,
  parseChildLastKnownLocation,
  parseChildren,
} from './parent.parsers';
import { parseRewardRequests } from './parent-reward.parsers';
import { parseAppConfig, parseQuranSurahs } from '../../shared/support/data/support.models';

/**
 * `GET /children` has been seen bare, under `data`, and under `children` /
 * `members`; the family list also carries parent rows. Every one of those has
 * to land on the same children, or a newly added child disappears on refresh.
 */
describe('parent children parsers', () => {
  it('reads the list inside data.children', () => {
    const kids = parseChildren({
      data: { children: [{ id: 'c-1', name: 'يوسف', role: 'child' }] },
    });

    expect(kids.map((kid) => kid.id)).toEqual(['c-1']);
    expect(kids[0].name).toBe('يوسف');
  });

  it('reads a bare members list and drops the parent rows', () => {
    const kids = parseChildren({
      members: [
        { id: 'u-1', name: 'الأب', role: 'parent' },
        { id: 'c-1', name: 'سلمى', role: 'child' },
      ],
    });

    expect(kids.map((kid) => kid.name)).toEqual(['سلمى']);
  });

  it('finds the list one data level deeper', () => {
    const kids = parseChildren({ data: { family: { children: [{ id: 'c-1', name: 'عمر' }] } } });

    expect(kids).toHaveLength(1);
    expect(kids[0].id).toBe('c-1');
  });

  it('keeps a row with no role and drops rows without id or name', () => {
    const kids = parseChildren({
      data: [
        { id: 'c-1', name: 'يوسف' },
        { id: 'c-2' },
        { name: 'بلا معرّف' },
      ],
    });

    expect(kids.map((kid) => kid.id)).toEqual(['c-1']);
  });

  it('reads the single record behind GET /children/{id} unwrapped', () => {
    const child = parseChildDetails({
      data: { id: 'c-1', name: 'يوسف', age: '7', stage: 'primary' },
    });

    expect(child?.id).toBe('c-1');
    expect(child?.age).toBe('7');
  });
});

/**
 * The checklist answers task *instances* (`task_id`, `status`), not the
 * assignment rows `GET /tasks` sends. The parent row still has to show the
 * child's done state and delete by the task id.
 */
describe('parent checklist parser', () => {
  const payload = {
    date: '2026-11-15',
    prayers: [{ prayer: 'fajr', label: 'الفجر', done: true }],
    tasks: [
      {
        instance_id: 220,
        task_id: 6,
        title: 'مراجعة',
        points_reward: 0,
        status: 'completed',
      },
      {
        instance_id: 221,
        task_id: 7,
        title: 'ترتيب الغرفة',
        points_reward: 5,
        status: 'pending',
      },
    ],
  };

  it('takes the task id from the instance row', () => {
    expect(parseChecklist(payload).tasks.map((task) => task.id)).toEqual(['6', '7']);
  });

  it('reads done from the instance status', () => {
    expect(parseChecklist(payload).tasks.map((task) => task.done)).toEqual([true, false]);
  });
});

describe('backend reply 2026-12-07 contracts', () => {
  it('reads last_known from GET /children/{id}/location and handles null', () => {
    const coord = parseChildLastKnownLocation(
      {
        last_known: {
          lat: 30.0444,
          lng: 31.2357,
          address: null,
          recorded_at: '2026-12-07T14:22:03+00:00',
          age_minutes: 3,
        },
      },
      '3',
      'أحمد',
      true,
    );
    expect(coord).toMatchObject({
      childId: '3',
      name: 'أحمد',
      lat: 30.0444,
      lng: 31.2357,
      isOnline: true,
    });
    expect(parseChildLastKnownLocation({ last_known: null }, '3')).toBeNull();
  });

  it('reads icon_emoji and points_spent on reward requests (S-16)', () => {
    const requests = parseRewardRequests({
      requests: [
        {
          id: 3,
          reward_title: 'مكافأة',
          icon_emoji: '🎮',
          cost_points: 20,
          points_spent: 15,
          child_name: 'أحمد',
          status: 'pending',
        },
      ],
    });
    expect(requests[0]).toMatchObject({
      id: '3',
      iconEmoji: '🎮',
      pointsSpent: 15,
      childName: 'أحمد',
    });
  });

  it('reads home_radius_m from { config } (S-02 / B-11)', () => {
    expect(parseAppConfig({ config: { home_radius_m: 200 } }).homeRadiusM).toBe(200);
    expect(parseAppConfig({ config: {} }).homeRadiusM).toBe(150);
  });

  it('reads 114 surah format from GET /quran-surahs (B-12)', () => {
    const surahs = parseQuranSurahs({
      surahs: [{ number: 1, name: 'الفاتحة', ayah_count: 7 }],
    });
    expect(surahs).toEqual([{ number: 1, name: 'الفاتحة', ayahCount: 7 }]);
  });
});
