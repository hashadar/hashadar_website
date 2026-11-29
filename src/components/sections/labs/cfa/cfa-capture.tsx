'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCfa } from '@/components/sections/labs/cfa/cfa-context';
import { CfaPageHeader, CfaReady } from '@/components/sections/labs/cfa/cfa-page-state';
import { CfaQuestionForm } from '@/components/sections/labs/cfa/cfa-question-form';
import { useCaptureDefaults } from '@/components/sections/labs/cfa/use-capture-defaults';
import {
  cfaCardClassName,
  cfaErrorClassName,
  cfaFieldClassName,
  cfaLabelClassName,
  cfaLinkClassName,
  cfaMutedClassName,
  cfaPrimaryButtonClassName,
  cfaSecondaryButtonClassName,
} from '@/components/sections/labs/cfa/cfa-ui';
import { cfa } from '@/data';
import { fill, stemPreview } from '@/lib/cfa/format';
import {
  nextFreePart,
  partLetter,
  planAddParts,
  usedParts,
  withGroupFields,
  type AddPartsPlan,
  type GroupPlacement,
} from '@/lib/cfa/groups';
import { imageFilesFrom, MAX_SCREENSHOTS_PER_CAPTURE } from '@/lib/cfa/images';
import { newCfaId, screenshotKey } from '@/lib/cfa/paths';
import { prepareScreenshot } from '@/lib/cfa/prepare-screenshot';
import { emptyDraft, type QuestionDraft } from '@/lib/cfa/question';
import { findModule, moduleName, readingName } from '@/lib/cfa/syllabus';
import type { CfaQuestion, CfaQuestionInput } from '@/lib/cfa/types';
import { cn } from '@/lib/utils';

type PendingImage = { id: string; file: File; previewUrl: string };

type ReviewItem = {
  draft: QuestionDraft;
  answerOrigin: 'extracted' | 'missing';
  /** Add part: the letter Extraction read was taken, so the part was relabelled. */
  partNote?: string;
};

type Phase =
  | { kind: 'collect' }
  | { kind: 'working'; label: string }
  | { kind: 'error'; message: string }
  | {
      kind: 'review';
      items: ReviewItem[];
      index: number;
      warnings: string[];
      savedCount: number;
      /** Add part: how the new parts join the target's group. */
      addPlan: AddPartsPlan | null;
    };

export type CfaCaptureProps = {
  /** Add part: the Question whose group the new parts join (`?addTo=`). */
  addToQuestionId?: string | null;
};

export function CfaCapture({ addToQuestionId = null }: CfaCaptureProps) {
  const copy = cfa.capture;
  return (
    <div className="space-y-5">
      {addToQuestionId ? (
        <>
          <Link
            href={`/labs/cfa/questions/${encodeURIComponent(addToQuestionId)}`}
            className={cfaLinkClassName}
          >
            ← {copy.backToQuestionLabel}
          </Link>
          <CfaPageHeader heading={copy.addPartHeading} />
        </>
      ) : (
        <CfaPageHeader
          heading={copy.heading}
          description={copy.description}
          actions={
            <Link href="/labs/cfa/import" className={cfaLinkClassName}>
              {copy.importLinkLabel}
            </Link>
          }
        />
      )}
      <CfaReady>
        {addToQuestionId ? (
          <AddPartFlow questionId={addToQuestionId} />
        ) : (
          <CaptureFlow target={null} />
        )}
      </CfaReady>
    </div>
  );
}

function AddPartFlow({ questionId }: { questionId: string }) {
  const { bank } = useCfa();
  const target = bank.questions.find((item) => item.id === questionId) ?? null;
  if (!target) {
    return (
      <p className={cfaMutedClassName} role="status">
        {cfa.capture.addPartNotFoundLabel}{' '}
        <Link href="/labs/cfa/questions" className={cfaLinkClassName}>
          {cfa.questionDetail.backLabel}
        </Link>
      </p>
    );
  }
  return <CaptureFlow target={target} />;
}

/**
 * Module, Reading and Source for this Capture. A normal Capture uses (and
 * remembers) this device's defaults; Add part takes them from the target
 * Question and leaves the remembered defaults alone.
 */
function useCaptureContext(target: CfaQuestion | null) {
  const [stored, setStored] = useCaptureDefaults();
  const [fromTarget, setFromTarget] = useState(() =>
    target
      ? { moduleId: target.module, readingId: target.reading, source: target.source ?? '' }
      : null,
  );
  return fromTarget
    ? ([fromTarget, setFromTarget] as const)
    : ([stored, setStored] as const);
}

function CaptureFlow({ target }: { target: CfaQuestion | null }) {
  const copy = cfa.capture;
  const router = useRouter();
  const { lab, syllabus, bank, updateBank } = useCfa();
  const [defaults, setDefaults] = useCaptureContext(target);
  const promoted = useRef(false);
  const [images, setImages] = useState<PendingImage[]>([]);
  const [uploadedKeys, setUploadedKeys] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: 'collect' });
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const selectedModule = findModule(syllabus, defaults.moduleId);

  const addFiles = useCallback((files: File[]) => {
    if (files.length === 0) return;
    setNotice(null);
    setUploadedKeys([]);
    setImages((current) => {
      const room = MAX_SCREENSHOTS_PER_CAPTURE - current.length;
      const added = files.slice(0, Math.max(0, room)).map((file) => ({
        id: newCfaId('img'),
        file,
        previewUrl: URL.createObjectURL(file),
      }));
      return [...current, ...added];
    });
  }, []);

  // Paste a screenshot from the clipboard anywhere on the page (desktop).
  useEffect(() => {
    if (phase.kind !== 'collect') return;
    function onPaste(event: ClipboardEvent) {
      const files = event.clipboardData ? imageFilesFrom(event.clipboardData.items) : [];
      if (files.length > 0) {
        event.preventDefault();
        addFiles(files);
      }
    }
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addFiles, phase.kind]);

  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  useEffect(
    () => () => {
      for (const image of imagesRef.current) URL.revokeObjectURL(image.previewUrl);
    },
    [],
  );

  function removeImage(id: string) {
    setUploadedKeys([]);
    setImages((current) => {
      const image = current.find((item) => item.id === id);
      if (image) URL.revokeObjectURL(image.previewUrl);
      return current.filter((item) => item.id !== id);
    });
  }

  async function uploadAll(): Promise<string[]> {
    if (!lab) throw new Error(cfa.common.notConfiguredLabel);
    if (uploadedKeys.length === images.length && uploadedKeys.length > 0) return uploadedKeys;
    const captureId = newCfaId('capture');
    const keys: string[] = [];
    for (const [index, image] of images.entries()) {
      const prepared = await prepareScreenshot(image.file);
      const key = screenshotKey(captureId, index, prepared.extension);
      await lab.screenshots.upload(key, prepared.blob, prepared.contentType);
      keys.push(key);
    }
    setUploadedKeys(keys);
    return keys;
  }

  function baseDraft(keys: string[]): QuestionDraft {
    return emptyDraft({
      module: defaults.moduleId,
      reading: defaults.readingId,
      source: defaults.source,
      screenshotKeys: keys,
    });
  }

  /**
   * Group fields and notes for `parts.length` new Questions. A normal Capture
   * links several questions as a new group; Add part appends every one to the
   * target's group after its last part.
   */
  function placeParts(parts: Array<string | null | undefined>): {
    addPlan: AddPartsPlan | null;
    placements: Array<{ fields: GroupPlacement; note?: string }>;
  } {
    if (!target) {
      const groupId = parts.length > 1 ? newCfaId('group') : null;
      return {
        addPlan: null,
        placements: parts.map((part, index) => ({
          fields: {
            groupId,
            groupOrder: groupId ? index : null,
            groupPart: groupId ? (part ?? partLetter(index)) : null,
          },
        })),
      };
    }
    const addPlan = planAddParts(target, bank.questions, () => newCfaId('group'));
    const taken = usedParts(addPlan.existing);
    return {
      addPlan,
      placements: parts.map((wanted, index) => {
        const { part, changed } = nextFreePart(taken, wanted);
        taken.push(part);
        return {
          fields: { groupId: addPlan.groupId, groupOrder: addPlan.nextOrder + index, groupPart: part },
          note: changed
            ? fill(copy.partRelabelledNote, { wanted: (wanted ?? '').trim().toLowerCase(), part })
            : undefined,
        };
      }),
    };
  }

  /** Add part: the group's first saved part, whose stem carries the shared scenario. */
  function earlierParts() {
    if (!target) return undefined;
    const { existing } = planAddParts(target, bank.questions, () => '');
    return { labels: usedParts(existing), stem: existing[0]?.stem ?? target.stem };
  }

  async function extract() {
    if (!lab || images.length === 0) return;
    try {
      setPhase({ kind: 'working', label: copy.uploadingLabel });
      const keys = await uploadAll();
      setPhase({ kind: 'working', label: copy.extractingLabel });
      const result = await lab.assist.extract({
        screenshotKeys: keys,
        moduleName: moduleName(syllabus, defaults.moduleId),
        readingName: readingName(syllabus, defaults.moduleId, defaults.readingId),
        ...(target ? { earlierParts: earlierParts() } : {}),
      });
      if (!result.ok) {
        setPhase({ kind: 'error', message: result.error });
        return;
      }
      // Several questions from one Capture are parts of one Question group:
      // skipped parts are not saved; the rest keep their extraction order.
      const { addPlan, placements } = placeParts(result.questions.map((question) => question.part));
      setPhase({
        kind: 'review',
        index: 0,
        savedCount: 0,
        warnings: result.warnings,
        addPlan,
        items: result.questions.map((question, index) => ({
          answerOrigin: question.answer ? 'extracted' : 'missing',
          partNote: placements[index].note,
          draft: {
            ...baseDraft(keys),
            stem: question.stem,
            options: question.options,
            answer: question.answer,
            explanation: question.explanation ?? '',
            calculator: question.calculator ?? '',
            ...placements[index].fields,
          },
        })),
      });
    } catch (error) {
      setPhase({
        kind: 'error',
        message: error instanceof Error && error.message ? error.message : copy.extractErrorLabel,
      });
    }
  }

  async function enterManually() {
    try {
      const keys = images.length > 0 ? await uploadAll() : [];
      const { addPlan, placements } = placeParts([null]);
      setPhase({
        kind: 'review',
        index: 0,
        savedCount: 0,
        warnings: [],
        addPlan,
        items: [
          {
            draft: { ...baseDraft(keys), ...(addPlan ? placements[0].fields : {}) },
            answerOrigin: 'missing',
          },
        ],
      });
    } catch (error) {
      setPhase({
        kind: 'error',
        message: error instanceof Error && error.message ? error.message : copy.extractErrorLabel,
      });
    }
  }

  function resetCapture(message: string | null) {
    for (const image of images) URL.revokeObjectURL(image.previewUrl);
    setImages([]);
    setUploadedKeys([]);
    setNotice(message);
    setPhase({ kind: 'collect' });
  }

  async function discard() {
    if (lab) {
      await Promise.allSettled(uploadedKeys.map((key) => lab.screenshots.remove(key)));
    }
    resetCapture(null);
  }

  function advance(saved: boolean) {
    if (phase.kind !== 'review') return;
    const savedCount = phase.savedCount + (saved ? 1 : 0);
    if (phase.index + 1 < phase.items.length) {
      setPhase({ ...phase, index: phase.index + 1, savedCount });
      return;
    }
    if (savedCount === 0) {
      void discard();
      return;
    }
    if (target) {
      router.push(`/labs/cfa/questions/${encodeURIComponent(target.id)}`);
      return;
    }
    resetCapture(copy.savedLabel);
  }

  /**
   * Add part to a standalone Question: before the first new part is saved,
   * the target becomes part (a) of the new group. It keeps its id, so its
   * Attempts, Flags and Mistakes deck state stay; only group fields change.
   */
  async function promoteTarget(plan: AddPartsPlan) {
    if (!lab || !target || !plan.promote || promoted.current) return;
    const current = bank.questions.find((item) => item.id === target.id) ?? target;
    if (current.groupId !== plan.groupId) {
      const updated = await lab.service.updateQuestion(
        current.id,
        withGroupFields(current, plan.promote),
      );
      updateBank((value) => ({
        ...value,
        questions: value.questions.map((item) => (item.id === updated.id ? updated : item)),
      }));
    }
    promoted.current = true;
  }

  async function save(input: CfaQuestionInput) {
    if (!lab) throw new Error(cfa.common.notConfiguredLabel);
    if (phase.kind === 'review' && phase.addPlan) await promoteTarget(phase.addPlan);
    const question = await lab.service.createQuestion(input);
    updateBank((value) => ({ ...value, questions: [...value.questions, question] }));
    setDefaults({ moduleId: input.module, readingId: input.reading, source: input.source ?? '' });
    advance(true);
  }

  const localUrls = useMemo(() => images.map((image) => image.previewUrl), [images]);

  if (phase.kind === 'review') {
    const item = phase.items[phase.index];
    // Add part counts the parts already in the group, so "Part c of 3".
    const groupSize = (phase.addPlan?.existing.length ?? 0) + phase.items.length;
    return (
      <div className="space-y-4">
        {phase.addPlan ? <AddPartTarget target={target} plan={phase.addPlan} /> : null}
        {phase.items.length > 1 || phase.addPlan ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={cfaMutedClassName}>
              {phase.items.length > 1 ? (
                <>
                  {fill(copy.multipleFoundLabel, { count: phase.items.length })}{' '}
                  {fill(copy.questionOfLabel, { index: phase.index + 1, count: phase.items.length })}
                  {item.draft.groupPart ? ' · ' : null}
                </>
              ) : null}
              {item.draft.groupPart
                ? fill(phase.addPlan ? copy.partOfGroupLabel : copy.partOfLabel, {
                    part: item.draft.groupPart,
                    count: groupSize,
                  })
                : null}
            </p>
            {phase.items.length > 1 ? (
              <button type="button" className={cfaSecondaryButtonClassName} onClick={() => advance(false)}>
                {copy.skipLabel}
              </button>
            ) : null}
          </div>
        ) : null}
        {item.partNote ? (
          <p className={cn(cfaCardClassName, 'p-3 font-body text-sm')} role="note">
            {item.partNote}
          </p>
        ) : null}
        <CfaQuestionForm
          key={`${phase.index}-${item.draft.screenshotKeys.join(',')}`}
          initial={item.draft}
          answerOrigin={item.answerOrigin}
          excludeQuestionId={target?.id}
          warnings={phase.warnings}
          localScreenshotUrls={localUrls}
          onSave={save}
          onCancel={() => void discard()}
          onContextChange={(draft) =>
            setDefaults({ moduleId: draft.module, readingId: draft.reading, source: draft.source })
          }
        />
      </div>
    );
  }

  const working = phase.kind === 'working';

  return (
    <div className="space-y-5">
      {target ? (
        <AddPartTarget
          target={target}
          plan={planAddParts(target, bank.questions, () => '')}
        />
      ) : null}
      {notice ? (
        <p className={cn(cfaCardClassName, 'p-3 font-body text-sm')} role="status">
          {notice}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={cfaLabelClassName}>
          {copy.moduleLabel}
          <select
            className={cfaFieldClassName}
            value={defaults.moduleId}
            disabled={working}
            onChange={(event) => {
              const next = findModule(syllabus, event.target.value);
              setDefaults({
                ...defaults,
                moduleId: event.target.value,
                readingId: next?.readings[0]?.id ?? '',
              });
            }}
          >
            {syllabus.modules.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className={cfaLabelClassName}>
          {copy.readingLabel}
          <select
            className={cfaFieldClassName}
            value={defaults.readingId}
            disabled={working}
            onChange={(event) => setDefaults({ ...defaults, readingId: event.target.value })}
          >
            {(selectedModule?.readings ?? []).map((reading) => (
              <option key={reading.id} value={reading.id}>
                {reading.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div>
        <label className={cfaLabelClassName}>
          {copy.sourceLabel}
          <input
            className={cfaFieldClassName}
            value={defaults.source}
            placeholder={copy.sourcePlaceholder}
            disabled={working}
            aria-describedby="cfa-capture-source-help"
            onChange={(event) => setDefaults({ ...defaults, source: event.target.value })}
          />
        </label>
        <p id="cfa-capture-source-help" className="mt-1 font-body text-xs text-[var(--mono-500)]">
          {copy.sourceHelp}
        </p>
      </div>

      <div
        className="space-y-3 rounded-lg border-2 border-dashed border-[var(--border)] p-4"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          addFiles(
            Array.from(event.dataTransfer.files).filter((file) => file.type.startsWith('image/')),
          );
        }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={cfaPrimaryButtonClassName}
            disabled={working || images.length >= MAX_SCREENSHOTS_PER_CAPTURE}
            onClick={() => fileInput.current?.click()}
          >
            {copy.addScreenshotsLabel}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            aria-label={copy.addScreenshotsLabel}
            onChange={(event) => {
              addFiles(Array.from(event.target.files ?? []));
              event.target.value = '';
            }}
          />
          <p className={cfaMutedClassName}>{fill(copy.maxScreenshotsLabel, { max: MAX_SCREENSHOTS_PER_CAPTURE })}</p>
        </div>
        <p className={cfaMutedClassName}>{copy.pasteHint}</p>

        {images.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((image, index) => (
              <li key={image.id} className="relative">
                {/* Local object URL preview; never leaves the device until upload. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.previewUrl}
                  alt={fill(copy.screenshotAlt, { index: index + 1 })}
                  className="h-40 w-full rounded-md border border-[var(--border)] bg-white object-contain"
                />
                <button
                  type="button"
                  disabled={working}
                  onClick={() => removeImage(image.id)}
                  aria-label={fill(copy.removeScreenshotLabel, { index: index + 1 })}
                  className="absolute right-1 top-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--background)] font-body text-lg leading-none text-[var(--foreground)] shadow ring-1 ring-[var(--border)]"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {phase.kind === 'working' ? (
        <p className={cfaMutedClassName} role="status" aria-live="polite">
          {phase.label}
        </p>
      ) : null}

      {phase.kind === 'error' ? (
        <div className="space-y-1" role="alert">
          <p className={cfaErrorClassName}>{copy.extractErrorLabel}</p>
          <p className={cfaMutedClassName}>{phase.message}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={cfaPrimaryButtonClassName}
          disabled={working || images.length === 0}
          onClick={() => void extract()}
        >
          {phase.kind === 'error' ? copy.retryExtractLabel : copy.extractLabel}
        </button>
        <button
          type="button"
          className={cfaSecondaryButtonClassName}
          disabled={working}
          onClick={() => void enterManually()}
        >
          {copy.manualEntryLabel}
        </button>
        {images.length > 0 ? (
          <button
            type="button"
            className={cfaSecondaryButtonClassName}
            disabled={working}
            onClick={() => void discard()}
          >
            {copy.discardLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Add part: which Question the new parts join. */
function AddPartTarget({ target, plan }: { target: CfaQuestion | null; plan: AddPartsPlan }) {
  const copy = cfa.capture;
  if (!target) return null;
  const labels = usedParts(plan.existing);
  return (
    <div className={cn(cfaCardClassName, 'space-y-1 p-3')}>
      <p className="font-body text-xs uppercase tracking-wide text-[var(--mono-500)]">
        {copy.addPartTargetLabel}
      </p>
      <p className="font-body text-sm">{stemPreview(plan.existing[0]?.stem ?? target.stem)}</p>
      <p className={cfaMutedClassName}>
        {fill(copy.addPartDescription, { last: labels[labels.length - 1] ?? 'a' })}
      </p>
    </div>
  );
}
