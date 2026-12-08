import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CfaCapture } from '@/components/sections/labs/cfa/cfa-capture';
import { createTestLab, renderWithLab } from '@/components/sections/labs/cfa/cfa-test-utils';
import { cfa } from '@/data';
import { parseExtractionOutput } from '@/lib/cfa/extraction';
import { CAPTURE_DEFAULTS_STORAGE_KEY } from '@/lib/cfa/capture';
import { fill } from '@/lib/cfa/format';
import { makeGroup, makeQuestion } from '@/test/fixtures/cfa';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('@/lib/cfa/prepare-screenshot', () => ({
  prepareScreenshot: vi.fn(async (file: File) => ({
    blob: file,
    contentType: 'image/png',
    extension: 'png',
  })),
}));

beforeEach(() => {
  window.localStorage.clear();
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => cleanup());

const placeholderExtraction = parseExtractionOutput({
  questions: [
    {
      stem: '1. Placeholder widget question?',
      options: { A: 'One', B: 'Two', C: 'Three' },
      answer: null,
      explanation: null,
      calculator: null,
    },
  ],
});

describe('CfaCapture', () => {
  it('uploads screenshots, extracts, and saves a confirmed Question with its screenshots', async () => {
    const user = userEvent.setup();
    const extract = vi.fn(async () => placeholderExtraction);
    const { lab, store, screenshots } = createTestLab({}, { extract });
    renderWithLab(<CfaCapture />, lab);

    const moduleSelect = await screen.findByLabelText(cfa.capture.moduleLabel);
    const secondModule = cfa.syllabus.modules[2];
    await user.selectOptions(moduleSelect, secondModule.id);
    await user.type(screen.getByLabelText(cfa.capture.sourceLabel), 'Placeholder set');

    const file = new File(['png'], 'shot.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText(cfa.capture.addScreenshotsLabel, { selector: 'input' }), file);
    expect(screen.getByAltText('Screenshot 1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: cfa.capture.extractLabel }));

    expect(await screen.findByText(cfa.form.answerMissingNote)).toBeInTheDocument();
    expect(extract).toHaveBeenCalledWith(
      expect.objectContaining({
        moduleName: secondModule.name,
        screenshotKeys: [expect.stringMatching(/^screenshots\/capture-[^/]+\/1\.png$/)],
      }),
    );
    expect(screenshots.objects.size).toBe(1);

    await user.click(screen.getByRole('radio', { name: /Two/ }));
    await user.click(screen.getByRole('checkbox', { name: /correct answer is B/ }));
    await user.click(screen.getByRole('button', { name: cfa.form.saveLabel }));

    expect(await screen.findByText(cfa.capture.savedLabel)).toBeInTheDocument();
    const [saved] = await store.listQuestions();
    expect(saved).toMatchObject({
      module: secondModule.id,
      reading: secondModule.readings[0].id,
      answer: 'B',
      stem: 'Placeholder widget question?',
      los: null,
      source: 'Placeholder set',
      screenshotKeys: [expect.stringMatching(/^screenshots\//)],
    });

    // The next capture starts from the same Module, Reading and source.
    expect(screen.getByLabelText(cfa.capture.moduleLabel)).toHaveValue(secondModule.id);
    expect(screen.getByLabelText(cfa.capture.sourceLabel)).toHaveValue('Placeholder set');
    expect(JSON.parse(window.localStorage.getItem(CAPTURE_DEFAULTS_STORAGE_KEY) ?? '{}')).toMatchObject({
      moduleId: secondModule.id,
      source: 'Placeholder set',
    });
  });

  it('saves the parts of a multi-part question as one Question group', async () => {
    const user = userEvent.setup();
    const scenario = 'Placeholder Co. reports the gizmo exhibit below.\n\n| Year | Gizmos |\n|---|---|\n| 1 | 10 |';
    const extract = vi.fn(async () =>
      parseExtractionOutput({
        questions: ['a', 'b', 'c'].map((part) => ({
          stem: `1${part}. ${scenario}\n\nPlaceholder part ${part}?`,
          options: { A: 'One', B: 'Two', C: 'Three' },
          answer: 'A',
          explanation: null,
          calculator: null,
          part,
        })),
      }),
    );
    const { lab, store, screenshots } = createTestLab({}, { extract });
    renderWithLab(<CfaCapture />, lab);

    const file = new File(['png'], 'shot.png', { type: 'image/png' });
    await user.upload(
      await screen.findByLabelText(cfa.capture.addScreenshotsLabel, { selector: 'input' }),
      file,
    );
    await user.click(screen.getByRole('button', { name: cfa.capture.extractLabel }));

    async function confirmAndSave() {
      await user.click(await screen.findByRole('checkbox', { name: /correct answer is A/ }));
      await user.click(screen.getByRole('button', { name: cfa.form.saveLabel }));
    }

    expect(await screen.findByText(/Part a of 3/)).toBeInTheDocument();
    expect(screen.getByText(/Question 1 of 3/)).toBeInTheDocument();
    await confirmAndSave();

    // Skip part b; part c keeps its place after a.
    expect(await screen.findByText(/Part b of 3/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: cfa.capture.skipLabel }));
    expect(await screen.findByText(/Part c of 3/)).toBeInTheDocument();
    // Part a shares the scenario but is not flagged as a near-duplicate.
    expect(screen.queryByText(cfa.form.duplicateHeading)).not.toBeInTheDocument();
    await confirmAndSave();

    expect(await screen.findByText(cfa.capture.savedLabel)).toBeInTheDocument();
    const saved = (await store.listQuestions()).sort((x, y) => (x.groupOrder ?? 0) - (y.groupOrder ?? 0));
    expect(saved).toHaveLength(2);
    expect(saved[0].groupId).toMatch(/^group-/);
    expect(saved.map(({ groupId, groupOrder, groupPart }) => ({ groupId, groupOrder, groupPart }))).toEqual([
      { groupId: saved[0].groupId, groupOrder: 0, groupPart: 'a' },
      { groupId: saved[0].groupId, groupOrder: 2, groupPart: 'c' },
    ]);
    expect(saved[0].stem.startsWith('Placeholder Co.')).toBe(true);
    expect(saved[0].screenshotKeys).toEqual(saved[1].screenshotKeys);
    expect(screenshots.objects.size).toBe(1);
  });

  it('leaves a single extracted question out of any group', async () => {
    const user = userEvent.setup();
    const extract = vi.fn(async () => placeholderExtraction);
    const { lab, store } = createTestLab({}, { extract });
    renderWithLab(<CfaCapture />, lab);
    await user.upload(
      await screen.findByLabelText(cfa.capture.addScreenshotsLabel, { selector: 'input' }),
      new File(['png'], 'shot.png', { type: 'image/png' }),
    );
    await user.click(screen.getByRole('button', { name: cfa.capture.extractLabel }));
    await user.click(await screen.findByRole('radio', { name: /Two/ }));
    await user.click(screen.getByRole('checkbox', { name: /correct answer is B/ }));
    await user.click(screen.getByRole('button', { name: cfa.form.saveLabel }));
    expect(await screen.findByText(cfa.capture.savedLabel)).toBeInTheDocument();
    expect((await store.listQuestions())[0]).toMatchObject({
      groupId: null,
      groupOrder: null,
      groupPart: null,
    });
  });

  it('adds a pasted screenshot', async () => {
    const { lab } = createTestLab();
    renderWithLab(<CfaCapture />, lab);
    await screen.findByLabelText(cfa.capture.moduleLabel);

    const file = new File(['png'], 'pasted.png', { type: 'image/png' });
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', {
      value: { items: [{ kind: 'file', type: 'image/png', getAsFile: () => file }] },
    });
    window.dispatchEvent(event);

    await waitFor(() => expect(screen.getByAltText('Screenshot 1')).toBeInTheDocument());
    expect(event.defaultPrevented).toBe(true);
  });

  it('removes uploaded screenshots when the capture is abandoned', async () => {
    const user = userEvent.setup();
    const extract = vi.fn(async () => ({ ok: false as const, error: 'Model unavailable' }));
    const { lab, screenshots } = createTestLab({}, { extract });
    renderWithLab(<CfaCapture />, lab);

    const file = new File(['png'], 'shot.png', { type: 'image/png' });
    await user.upload(
      await screen.findByLabelText(cfa.capture.addScreenshotsLabel, { selector: 'input' }),
      file,
    );
    await user.click(screen.getByRole('button', { name: cfa.capture.extractLabel }));
    expect(await screen.findByText('Model unavailable')).toBeInTheDocument();
    expect(screenshots.objects.size).toBe(1);

    await user.click(screen.getByRole('button', { name: cfa.capture.discardLabel }));
    await waitFor(() => expect(screenshots.objects.size).toBe(0));
  });

  describe('Add part', () => {
    const targetModule = cfa.syllabus.modules[3];
    const targetReading = targetModule.readings[targetModule.readings.length - 1];

    function extractionWith(part: string | null) {
      return parseExtractionOutput({
        questions: [
          {
            stem: 'Placeholder scenario.\n\nPlaceholder new part?',
            options: { A: 'One', B: 'Two', C: 'Three' },
            answer: 'A',
            explanation: null,
            calculator: null,
            part,
          },
        ],
      });
    }

    async function uploadAndExtract(user: ReturnType<typeof userEvent.setup>) {
      await user.upload(
        await screen.findByLabelText(cfa.capture.addScreenshotsLabel, { selector: 'input' }),
        new File(['png'], 'part.png', { type: 'image/png' }),
      );
      await user.click(screen.getByRole('button', { name: cfa.capture.extractLabel }));
    }

    async function confirmAndSave(user: ReturnType<typeof userEvent.setup>) {
      await user.click(await screen.findByRole('checkbox', { name: /correct answer is A/ }));
      await user.click(screen.getByRole('button', { name: cfa.form.saveLabel }));
    }

    it('promotes a standalone Question to part (a) and saves the new part after it', async () => {
      const user = userEvent.setup();
      push.mockClear();
      const target = makeQuestion({
        module: targetModule.id,
        reading: targetReading.id,
        source: 'Placeholder book',
        stem: 'Placeholder scenario.\n\nPlaceholder first part?',
      });
      const extract = vi.fn(async () => extractionWith(null));
      const { lab, store } = createTestLab({ questions: [target] }, { extract });
      renderWithLab(<CfaCapture addToQuestionId={target.id} />, lab);

      expect(await screen.findByRole('heading', { name: cfa.capture.addPartHeading })).toBeInTheDocument();
      expect(screen.getByText(cfa.capture.addPartTargetLabel)).toBeInTheDocument();
      expect(screen.getByLabelText(cfa.capture.moduleLabel)).toHaveValue(targetModule.id);
      expect(screen.getByLabelText(cfa.capture.readingLabel)).toHaveValue(targetReading.id);
      expect(screen.getByLabelText(cfa.capture.sourceLabel)).toHaveValue('Placeholder book');

      await uploadAndExtract(user);
      expect(extract).toHaveBeenCalledWith(
        expect.objectContaining({ earlierParts: { labels: ['a'], stem: target.stem } }),
      );
      expect(await screen.findByText(fill(cfa.capture.partOfGroupLabel, { part: 'b', count: 2 }))).toBeInTheDocument();
      // The target shares the scenario but is not flagged as a near-duplicate.
      expect(screen.queryByText(cfa.form.duplicateHeading)).not.toBeInTheDocument();
      await confirmAndSave(user);

      await waitFor(() => expect(push).toHaveBeenCalledWith(`/labs/cfa/questions/${target.id}`));
      const saved = await store.listQuestions();
      const promoted = saved.find((item) => item.id === target.id);
      const added = saved.find((item) => item.id !== target.id);
      expect(promoted).toMatchObject({
        stem: target.stem,
        source: 'Placeholder book',
        groupId: expect.stringMatching(/^group-/),
        groupOrder: 0,
        groupPart: 'a',
      });
      expect(added).toMatchObject({
        module: targetModule.id,
        reading: targetReading.id,
        groupId: promoted?.groupId,
        groupOrder: 1,
        groupPart: 'b',
      });
      // Remembered Capture defaults are left alone.
      expect(window.localStorage.getItem(CAPTURE_DEFAULTS_STORAGE_KEY)).toBeNull();
    });

    it('appends to an existing group and relabels a part letter that is taken', async () => {
      const user = userEvent.setup();
      const [a, b] = makeGroup(2, { module: targetModule.id, reading: targetReading.id });
      const extract = vi.fn(async () => extractionWith('b'));
      const { lab, store } = createTestLab({ questions: [b, a] }, { extract });
      renderWithLab(<CfaCapture addToQuestionId={b.id} />, lab);

      await uploadAndExtract(user);
      expect(extract).toHaveBeenCalledWith(
        expect.objectContaining({ earlierParts: { labels: ['a', 'b'], stem: a.stem } }),
      );
      expect(
        await screen.findByText(fill(cfa.capture.partRelabelledNote, { wanted: 'b', part: 'c' })),
      ).toBeInTheDocument();
      expect(screen.getByText(fill(cfa.capture.partOfGroupLabel, { part: 'c', count: 3 }))).toBeInTheDocument();
      await confirmAndSave(user);

      await waitFor(async () => expect(await store.listQuestions()).toHaveLength(3));
      const saved = await store.listQuestions();
      expect(saved.find((item) => item.id === a.id)).toEqual(a);
      expect(saved.find((item) => item.id === b.id)).toEqual(b);
      expect(saved.find((item) => item.id !== a.id && item.id !== b.id)).toMatchObject({
        groupId: a.groupId,
        groupOrder: 2,
        groupPart: 'c',
      });
    });

    it('leaves a standalone target unchanged when the new part is discarded', async () => {
      const user = userEvent.setup();
      const target = makeQuestion({ module: targetModule.id, reading: targetReading.id });
      const extract = vi.fn(async () => extractionWith(null));
      const { lab, store, screenshots } = createTestLab({ questions: [target] }, { extract });
      renderWithLab(<CfaCapture addToQuestionId={target.id} />, lab);

      await uploadAndExtract(user);
      await screen.findByText(fill(cfa.capture.partOfGroupLabel, { part: 'b', count: 2 }));
      await user.click(screen.getByRole('button', { name: cfa.common.cancelLabel }));

      await waitFor(() => expect(screenshots.objects.size).toBe(0));
      expect(await store.listQuestions()).toEqual([target]);
    });

    it('says so when the target Question is gone', async () => {
      const { lab } = createTestLab({ questions: [] });
      renderWithLab(<CfaCapture addToQuestionId="q-missing" />, lab);
      expect(await screen.findByText(cfa.capture.addPartNotFoundLabel)).toBeInTheDocument();
    });
  });
});
