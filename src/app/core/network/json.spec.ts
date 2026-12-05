import { listAt } from './json';

/**
 * The live API names its collections differently per endpoint (`transactions`,
 * `notifications`, `children`, …) and sometimes nests them one `data` deeper.
 * The child-add bug was `listAt` only seeing the top level.
 */
describe('listAt', () => {
  it('reads a named collection one data level deep', () => {
    const rows = listAt({ data: { transactions: [{ id: 't-1' }] } });

    expect(rows.map((row) => row['id'])).toEqual(['t-1']);
  });

  it('reads a feature key at the top level', () => {
    expect(listAt({ notifications: [{ id: 'n-1' }] })).toHaveLength(1);
  });

  it('skips a non-object array and reaches the collection beside it', () => {
    const rows = listAt({ data: { permissions: ['read'], children: [{ id: 'c-1' }] } });

    expect(rows.map((row) => row['id'])).toEqual(['c-1']);
  });

  it('honours an explicit key before any envelope', () => {
    const rows = listAt({ data: { members: [{ id: 'u-1' }], children: [{ id: 'c-1' }] } }, 'children');

    expect(rows.map((row) => row['id'])).toEqual(['c-1']);
  });

  it('stays empty when there is no collection to read', () => {
    expect(listAt({ ok: true, count: 0 })).toEqual([]);
  });
});
