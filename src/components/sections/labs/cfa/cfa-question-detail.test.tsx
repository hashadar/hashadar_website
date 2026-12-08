import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CfaQuestionDetail } from '@/components/sections/labs/cfa/cfa-question-detail';
import { createTestLab, renderWithLab } from '@/components/sections/labs/cfa/cfa-test-utils';
import { cfa } from '@/data';
import { fill } from '@/lib/cfa/format';
import { makeGroup, makeQuestion } from '@/test/fixtures/cfa';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

afterEach(() => cleanup());

describe('CfaQuestionDetail', () => {
  it('lists the sibling parts in order with links', async () => {
    const [a, b, c] = makeGroup(3, { module: cfa.syllabus.modules[0].id });
    const { lab } = createTestLab({ questions: [c, a, b, makeQuestion()] });
    renderWithLab(<CfaQuestionDetail questionId={b.id} />, lab);

    const heading = await screen.findByRole('heading', { name: cfa.questionDetail.partsHeading });
    const list = within(heading.closest('section') as HTMLElement).getByRole('list');
    const items = within(list).getAllByRole('listitem');
    expect(items.map((item) => item.textContent?.slice(0, 6))).toEqual(['Part a', 'Part b', 'Part c']);
    expect(items[1]).toHaveAttribute('aria-current', 'page');
    expect(within(items[1]).queryByRole('link')).not.toBeInTheDocument();
    expect(within(items[0]).getByRole('link', { name: 'Part a' })).toHaveAttribute(
      'href',
      `/labs/cfa/questions/${a.id}`,
    );
    expect(within(items[2]).getByRole('link', { name: 'Part c' })).toHaveAttribute(
      'href',
      `/labs/cfa/questions/${c.id}`,
    );
  });

  it('shows no parts list for a standalone Question', async () => {
    const question = makeQuestion({ module: cfa.syllabus.modules[0].id });
    const { lab } = createTestLab({ questions: [question] });
    renderWithLab(<CfaQuestionDetail questionId={question.id} />, lab);
    expect(await screen.findByRole('heading', { name: cfa.questionDetail.heading })).toBeInTheDocument();
    expect(screen.queryByText(cfa.questionDetail.partsHeading)).not.toBeInTheDocument();
  });

  it('deletes one part and keeps its siblings in the group', async () => {
    const user = userEvent.setup();
    const [a, b] = makeGroup(2, { module: cfa.syllabus.modules[0].id });
    const { lab, store } = createTestLab({ questions: [a, b] });
    renderWithLab(<CfaQuestionDetail questionId={a.id} />, lab);

    await user.click(await screen.findByRole('button', { name: cfa.questionDetail.deleteLabel }));
    expect(screen.getByText(cfa.questionDetail.deleteGroupNote)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: cfa.questionDetail.deleteConfirmButtonLabel }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/labs/cfa/questions'));
    expect(await store.listQuestions()).toEqual([b]);
  });

  it('links to Add part for a standalone Question', async () => {
    const question = makeQuestion({ module: cfa.syllabus.modules[0].id });
    const { lab } = createTestLab({ questions: [question] });
    renderWithLab(<CfaQuestionDetail questionId={question.id} />, lab);
    expect(await screen.findByRole('link', { name: cfa.questionDetail.addPartLabel })).toHaveAttribute(
      'href',
      `/labs/cfa/capture?addTo=${question.id}`,
    );
  });

  it('moves a part down and saves the new order', async () => {
    const user = userEvent.setup();
    const [a, b, c] = makeGroup(3, { module: cfa.syllabus.modules[0].id });
    const { lab, store } = createTestLab({ questions: [a, b, c] });
    renderWithLab(<CfaQuestionDetail questionId={a.id} />, lab);

    expect(await screen.findByRole('button', { name: fill(cfa.questionDetail.moveUpLabel, { part: 'a' }) })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: fill(cfa.questionDetail.moveDownLabel, { part: 'a' }) }));

    await waitFor(async () => {
      const saved = await store.listQuestions();
      expect(
        saved
          .sort((x, y) => (x.groupOrder ?? 0) - (y.groupOrder ?? 0))
          .map((item) => [item.id, item.groupPart]),
      ).toEqual([
        [b.id, 'b'],
        [a.id, 'a'],
        [c.id, 'c'],
      ]);
    });
    const heading = screen.getByRole('heading', { name: cfa.questionDetail.partsHeading });
    const items = within(within(heading.closest('section') as HTMLElement).getAllByRole('list')[0]).getAllByRole('listitem');
    expect(items.map((item) => item.textContent?.slice(0, 6))).toEqual(['Part b', 'Part a', 'Part c']);
  });

  it('relabels a part and refuses a label that is taken', async () => {
    const user = userEvent.setup();
    const [a, b] = makeGroup(2, { module: cfa.syllabus.modules[0].id });
    const { lab, store } = createTestLab({ questions: [a, b] });
    renderWithLab(<CfaQuestionDetail questionId={a.id} />, lab);

    const input = await screen.findByLabelText(fill(cfa.questionDetail.partLabelInputLabel, { part: 'b' }));
    await user.clear(input);
    await user.type(input, 'a');
    await user.click(screen.getByRole('button', { name: cfa.questionDetail.savePartLabelLabel }));
    expect(await screen.findByText(cfa.questionDetail.partLabelTakenLabel)).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'D');
    await user.click(screen.getByRole('button', { name: cfa.questionDetail.savePartLabelLabel }));
    await waitFor(async () =>
      expect((await store.listQuestions()).find((item) => item.id === b.id)?.groupPart).toBe('d'),
    );
    expect(await screen.findByRole('link', { name: 'Part d' })).toBeInTheDocument();
  });

  it('detaches a part, and the last remaining part with it', async () => {
    const user = userEvent.setup();
    const [a, b] = makeGroup(2, { module: cfa.syllabus.modules[0].id });
    const { lab, store } = createTestLab({ questions: [a, b] });
    renderWithLab(<CfaQuestionDetail questionId={a.id} />, lab);

    expect(await screen.findByText(cfa.questionDetail.detachLastNote)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: fill(cfa.questionDetail.detachAriaLabel, { part: 'b' }) }));

    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: cfa.questionDetail.partsHeading })).not.toBeInTheDocument(),
    );
    const saved = await store.listQuestions();
    expect(saved.map(({ groupId, groupOrder, groupPart }) => ({ groupId, groupOrder, groupPart }))).toEqual([
      { groupId: null, groupOrder: null, groupPart: null },
      { groupId: null, groupOrder: null, groupPart: null },
    ]);
    expect(saved.map((item) => item.stem).sort()).toEqual([a.stem, b.stem].sort());
  });
});
