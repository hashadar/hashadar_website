import { describe, expect, it } from 'vitest';
import {
  bankRows,
  detachPart,
  groupIndex,
  movePart,
  nextFreePart,
  partLetter,
  planAddParts,
  questionGroup,
  relabelPart,
  shuffleKeepingGroups,
  takeWithGroups,
  usedParts,
  withGroupFields,
} from '@/lib/cfa/groups';
import { seededRng, shuffle } from '@/lib/cfa/random';
import { makeGroup, makeQuestion } from '@/test/fixtures/cfa';

const ids = (list: Array<{ id: string }>) => list.map((item) => item.id);

describe('partLetter', () => {
  it('letters parts from a', () => {
    expect([0, 1, 2].map(partLetter)).toEqual(['a', 'b', 'c']);
    expect(partLetter(26)).toBe('27');
  });
});

describe('questionGroup', () => {
  it('lists the parts of a group in order, wherever they sit in the bank', () => {
    const [a, b, c] = makeGroup(3);
    const loose = makeQuestion();
    expect(ids(questionGroup(b, [c, loose, a, b]))).toEqual(ids([a, b, c]));
  });

  it('treats a standalone Question as its own group', () => {
    const loose = makeQuestion();
    expect(questionGroup(loose, [loose, ...makeGroup(2)])).toEqual([loose]);
  });

  it('indexes every group by id', () => {
    const first = makeGroup(2);
    const second = makeGroup(3);
    const index = groupIndex([second[2], makeQuestion(), ...first, second[0], second[1]]);
    expect([...index.keys()].sort()).toEqual(
      [first[0].groupId, second[0].groupId].sort(),
    );
    expect(ids(index.get(second[0].groupId as string) ?? [])).toEqual(ids(second));
  });
});

describe('takeWithGroups', () => {
  it('takes a whole group when it reaches any part, each part counting as one', () => {
    const [a, b, c] = makeGroup(3);
    const x = makeQuestion();
    const y = makeQuestion();
    const groups = groupIndex([a, b, c, x, y]);
    // Reaching part c first still takes a, b, c in order.
    expect(ids(takeWithGroups([x, c, y], 2, groups))).toEqual(ids([x, a, b, c]));
    // Overshoot is at most group size − 1.
    expect(takeWithGroups([x, c, y], 2, groups).length - 2).toBeLessThanOrEqual(2);
    expect(ids(takeWithGroups([x, y, c], 2, groups))).toEqual(ids([x, y]));
  });

  it('skips Questions already taken', () => {
    const [a, b] = makeGroup(2);
    const x = makeQuestion();
    const taken = new Set([x.id]);
    expect(ids(takeWithGroups([x, b, a], 5, groupIndex([a, b]), taken))).toEqual(ids([a, b]));
    expect([...taken].sort()).toEqual([a.id, b.id, x.id].sort());
  });
});

describe('shuffleKeepingGroups', () => {
  it('keeps parts adjacent and in order', () => {
    const group = makeGroup(3);
    const loose = Array.from({ length: 6 }, () => makeQuestion());
    for (const seed of [1, 2, 3, 4, 5]) {
      const result = ids(shuffleKeepingGroups([group[2], ...loose, group[0], group[1]], seededRng(seed)));
      const start = result.indexOf(group[0].id);
      expect(result.slice(start, start + 3)).toEqual(ids(group));
      expect(result).toHaveLength(9);
    }
  });

  it('is a plain shuffle when there are no groups', () => {
    const loose = Array.from({ length: 8 }, () => makeQuestion());
    expect(shuffleKeepingGroups(loose, seededRng(9))).toEqual(shuffle(loose, seededRng(9)));
  });
});

describe('nextFreePart', () => {
  it('keeps a free wanted letter, in lower case', () => {
    expect(nextFreePart(['a', 'b'], ' C ')).toEqual({ part: 'c', changed: false });
  });

  it('takes the first free letter when the wanted one is taken', () => {
    expect(nextFreePart(['a', 'c'], 'a')).toEqual({ part: 'b', changed: true });
  });

  it('takes the first free letter when none is wanted', () => {
    expect(nextFreePart(['a', 'b'])).toEqual({ part: 'c', changed: false });
    expect(nextFreePart([], null)).toEqual({ part: 'a', changed: false });
  });
});

describe('usedParts', () => {
  it('falls back to the letter by position for unlabelled parts', () => {
    expect(usedParts([{ groupPart: 'B' }, { groupPart: null }])).toEqual(['b', 'b']);
  });
});

describe('planAddParts', () => {
  it('promotes a standalone Question to part (a) of a new group', () => {
    const loose = makeQuestion();
    const plan = planAddParts(loose, [loose], () => 'group-new');
    expect(plan).toEqual({
      groupId: 'group-new',
      promote: { groupId: 'group-new', groupOrder: 0, groupPart: 'a' },
      existing: [loose],
      nextOrder: 1,
    });
  });

  it('appends after the last part of an existing group', () => {
    const [a, b] = makeGroup(2);
    const newGroupId = () => {
      throw new Error('not needed');
    };
    const plan = planAddParts(a, [b, a, { ...b, id: 'other', groupId: 'x', groupOrder: 9 }], newGroupId);
    expect(plan.groupId).toBe(a.groupId);
    expect(plan.promote).toBeNull();
    expect(ids(plan.existing)).toEqual(ids([a, b]));
    expect(plan.nextOrder).toBe(2);
  });

  it('appends after the highest groupOrder, even with gaps', () => {
    const [a, b] = makeGroup(2);
    const gapped = { ...b, groupOrder: 5 };
    expect(planAddParts(a, [a, gapped], () => '').nextOrder).toBe(6);
  });
});

describe('withGroupFields', () => {
  it('changes only the group fields of the save payload', () => {
    const loose = makeQuestion({ los: 'kept', source: 'kept source' });
    const input = withGroupFields(loose, { groupId: 'g', groupOrder: 0, groupPart: 'a' });
    expect(input).toMatchObject({ los: 'kept', source: 'kept source', stem: loose.stem });
    expect(input).toMatchObject({ groupId: 'g', groupOrder: 0, groupPart: 'a' });
    expect(input).not.toHaveProperty('id');
    expect(input).not.toHaveProperty('createdAt');
  });

  it('clears order and label for a standalone payload', () => {
    const [a] = makeGroup(2);
    expect(withGroupFields(a, { groupId: null, groupOrder: 3, groupPart: 'z' })).toMatchObject({
      groupId: null,
      groupOrder: null,
      groupPart: null,
    });
  });
});

describe('movePart', () => {
  it('swaps a part with its neighbour and renumbers the group', () => {
    const [a, b, c] = makeGroup(3);
    const changes = movePart([a, b, c], c.id, -1);
    expect(changes.map(({ question, fields }) => [question.id, fields.groupOrder, fields.groupPart])).toEqual([
      [c.id, 1, 'c'],
      [b.id, 2, 'b'],
    ]);
  });

  it('does nothing past either end', () => {
    const [a, b] = makeGroup(2);
    expect(movePart([a, b], a.id, -1)).toEqual([]);
    expect(movePart([a, b], b.id, 1)).toEqual([]);
  });

  it('normalises gapped orders and fills missing labels', () => {
    const [a, b] = makeGroup(2);
    const parts = [{ ...a, groupOrder: 4, groupPart: null }, { ...b, groupOrder: 9 }];
    const changes = movePart(parts, b.id, -1);
    expect(changes.map(({ question, fields }) => [question.id, fields.groupOrder, fields.groupPart])).toEqual([
      [b.id, 0, 'b'],
      [a.id, 1, 'a'],
    ]);
  });
});

describe('relabelPart', () => {
  it('sets a new lower-case label', () => {
    const [a, b] = makeGroup(2);
    const result = relabelPart([a, b], b.id, ' D ');
    expect(result).toEqual({
      ok: true,
      changes: [{ question: b, fields: { groupId: b.groupId, groupOrder: 1, groupPart: 'd' } }],
    });
  });

  it('refuses a label another part uses', () => {
    const [a, b] = makeGroup(2);
    expect(relabelPart([a, b], b.id, 'A')).toEqual({ ok: false, reason: 'taken' });
  });

  it('falls back to the letter by position when empty', () => {
    const [a, b] = makeGroup(2);
    const renamed = { ...b, groupPart: 'x' };
    const result = relabelPart([a, renamed], b.id, '  ');
    expect(result.ok && result.changes[0].fields.groupPart).toBe('b');
  });

  it('changes nothing when the label is the same', () => {
    const [a, b] = makeGroup(2);
    expect(relabelPart([a, b], a.id, 'a')).toEqual({ ok: true, changes: [] });
  });
});

describe('detachPart', () => {
  const standalone = { groupId: null, groupOrder: null, groupPart: null };

  it('makes one part standalone and leaves the rest', () => {
    const [a, b, c] = makeGroup(3);
    expect(detachPart([a, b, c], b.id)).toEqual([{ question: b, fields: standalone }]);
  });

  it('makes the last remaining part standalone too', () => {
    const [a, b] = makeGroup(2);
    expect(detachPart([a, b], a.id)).toEqual([
      { question: a, fields: standalone },
      { question: b, fields: standalone },
    ]);
  });
});

describe('bankRows', () => {
  it('shows a group as one row with every part, sorted by its newest part', () => {
    const [a, b] = makeGroup(2, { createdAt: '2026-11-01T10:00:00.000Z' });
    const newestPart = { ...b, createdAt: '2026-11-05T10:00:00.000Z' };
    const older = makeQuestion({ createdAt: '2026-11-03T10:00:00.000Z' });
    const rows = bankRows([older, newestPart, a], () => true);
    expect(rows.map((row) => row.kind)).toEqual(['group', 'question']);
    const group = rows[0];
    expect(group.kind === 'group' && ids(group.parts)).toEqual(ids([a, newestPart]));
  });

  it('shows the whole group when any part matches, and marks the matches', () => {
    const [a, b, c] = makeGroup(3);
    const rows = bankRows([a, b, c, makeQuestion()], (question) => question.id === b.id);
    expect(rows).toHaveLength(1);
    const [row] = rows;
    expect(row.kind === 'group' && ids(row.parts)).toEqual(ids([a, b, c]));
    expect(row.kind === 'group' && [...row.matched]).toEqual([b.id]);
  });

  it('hides a group when no part matches', () => {
    const group = makeGroup(2);
    const loose = makeQuestion();
    expect(bankRows([...group, loose], (question) => question.id === loose.id)).toEqual([
      { kind: 'question', key: loose.id, question: loose },
    ]);
  });

  it('shows a group of one as a plain row', () => {
    const [only] = makeGroup(1);
    expect(bankRows([only], () => true)).toEqual([{ kind: 'question', key: only.id, question: only }]);
  });
});
