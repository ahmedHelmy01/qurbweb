import { parseChecklist, parseChildDetails, parseChildren } from './parent.parsers';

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
