import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { CfaBank } from '@/components/sections/labs/cfa/cfa-bank';
import { createTestLab, renderWithLab } from '@/components/sections/labs/cfa/cfa-test-utils';
import { cfa } from '@/data';
import { fill } from '@/lib/cfa/format';
import { makeGroup, makeQuestion } from '@/test/fixtures/cfa';

afterEach(() => cleanup());

const moduleId = cfa.syllabus.modules[0].id;
const readingId = cfa.syllabus.modules[0].readings[0].id;

describe('CfaBank', () => {
  it('shows a Question group as one row with a chip per part', async () => {
    const [a, b, c] = makeGroup(3, { module: moduleId, reading: readingId });
    const loose = makeQuestion({ module: moduleId, reading: readingId, stem: 'Loose placeholder?' });
    const { lab } = createTestLab({ questions: [loose, c, a, b] });
    renderWithLab(<CfaBank />, lab);

    expect(
      await screen.findByText(fill(cfa.bank.countWithPartsLabel, { count: 2, parts: 4 })),
    ).toBeInTheDocument();
    expect(screen.getByText(fill(cfa.bank.partsBadgeLabel, { count: 3 }))).toBeInTheDocument();
    const chips = within(
      screen.getByRole('list', { name: fill(cfa.bank.partsBadgeLabel, { count: 3 }) }),
    ).getAllByRole('link');
    expect(chips.map((chip) => chip.textContent)).toEqual(['Part a', 'Part b', 'Part c']);
    expect(chips[2]).toHaveAttribute('href', `/labs/cfa/questions/${c.id}`);
    expect(chips.some((chip) => chip.hasAttribute('data-matched'))).toBe(false);
    expect(screen.getByRole('link', { name: /Loose placeholder/ })).toBeInTheDocument();
  });

  it('keeps the whole group when one part matches the search and marks that part', async () => {
    const user = userEvent.setup();
    const [a, b] = makeGroup(2, { module: moduleId, reading: readingId });
    const special = { ...b, stem: `${b.stem} zebra` };
    const { lab } = createTestLab({ questions: [a, special, makeQuestion({ module: moduleId })] });
    renderWithLab(<CfaBank />, lab);

    await user.type(await screen.findByLabelText(cfa.bank.searchLabel), 'zebra');
    const list = await screen.findByRole('list', { name: fill(cfa.bank.partsBadgeLabel, { count: 2 }) });
    const chips = within(list).getAllByRole('link');
    expect(chips).toHaveLength(2);
    expect(chips[0]).not.toHaveAttribute('data-matched');
    expect(chips[1]).toHaveAttribute('data-matched', 'true');
    expect(await screen.findByText(fill(cfa.bank.countWithPartsLabel, { count: 1, parts: 2 }))).toBeInTheDocument();
  });

  it('flags a group row when any part has an open Flag', async () => {
    const [a, b] = makeGroup(2, { module: moduleId, reading: readingId });
    const { lab } = createTestLab({ questions: [a, b], flags: [
        { id: 'flag-1', questionId: b.id, note: 'Placeholder note', resolvedAt: null, createdAt: '2026-11-02T10:00:00.000Z' },
      ] });
    renderWithLab(<CfaBank initialFlaggedOnly />, lab);
    expect(await screen.findByText(cfa.common.flaggedBadge)).toBeInTheDocument();
    expect(screen.getByText(fill(cfa.bank.partsBadgeLabel, { count: 2 }))).toBeInTheDocument();
  });

  it('counts standalone Questions as before', async () => {
    const { lab } = createTestLab({ questions: [makeQuestion({ module: moduleId }), makeQuestion({ module: moduleId })] });
    renderWithLab(<CfaBank />, lab);
    expect(await screen.findByText(fill(cfa.bank.countLabel, { count: 2 }))).toBeInTheDocument();
  });
});
