'use client';

import Link from 'next/link';
import { useDeferredValue, useMemo, useState } from 'react';
import { useCfa } from '@/components/sections/labs/cfa/cfa-context';
import { CfaPageHeader, CfaReady } from '@/components/sections/labs/cfa/cfa-page-state';
import {
  cfaBadgeClassName,
  cfaFieldClassName,
  cfaLabelClassName,
  cfaLinkClassName,
  cfaMutedClassName,
} from '@/components/sections/labs/cfa/cfa-ui';
import { cfa } from '@/data';
import { fill, stemPreview } from '@/lib/cfa/format';
import { bankRows, partLetter } from '@/lib/cfa/groups';
import { attemptCounts } from '@/lib/cfa/sets';
import type { CfaQuestion, CfaReviewState } from '@/lib/cfa/types';
import { moduleName, readingName } from '@/lib/cfa/syllabus';
import { cn } from '@/lib/utils';

export type CfaBankProps = {
  initialFlaggedOnly?: boolean;
};

export function CfaBank({ initialFlaggedOnly = false }: CfaBankProps) {
  const copy = cfa.bank;
  return (
    <div className="space-y-5">
      <CfaPageHeader
        heading={copy.heading}
        description={copy.description}
        actions={
          <div className="flex gap-4">
            <Link href="/labs/cfa/capture" className={cfaLinkClassName}>
              {cfa.capture.heading}
            </Link>
            <Link href="/labs/cfa/import" className={cfaLinkClassName}>
              {copy.importLinkLabel}
            </Link>
          </div>
        }
      />
      <CfaReady>
        <BankList initialFlaggedOnly={initialFlaggedOnly} />
      </CfaReady>
    </div>
  );
}

function BankList({ initialFlaggedOnly }: { initialFlaggedOnly: boolean }) {
  const copy = cfa.bank;
  const { bank, syllabus } = useCfa();
  const [search, setSearch] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(initialFlaggedOnly);
  const deferredSearch = useDeferredValue(search);

  const flagged = useMemo(
    () => new Set(bank.flags.filter((flag) => !flag.resolvedAt).map((flag) => flag.questionId)),
    [bank.flags],
  );
  const decks = useMemo(
    () => new Map(bank.reviewStates.map((state) => [state.questionId, state])),
    [bank.reviewStates],
  );
  const counts = useMemo(() => attemptCounts(bank.attempts), [bank.attempts]);

  // A group is one row, shown when any of its parts matches (docs/cfa/CONTEXT.md).
  const rows = useMemo(() => {
    const needle = deferredSearch.trim().toLowerCase();
    return bankRows(
      bank.questions,
      (question) =>
        (!moduleId || question.module === moduleId) &&
        (!flaggedOnly || flagged.has(question.id)) &&
        (!needle ||
          question.stem.toLowerCase().includes(needle) ||
          (question.los ?? '').toLowerCase().includes(needle)),
    );
  }, [bank.questions, deferredSearch, flagged, flaggedOnly, moduleId]);
  const partCount = rows.reduce(
    (total, row) => total + (row.kind === 'group' ? row.parts.length : 1),
    0,
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <label className={cfaLabelClassName}>
          {copy.searchLabel}
          <input
            type="search"
            className={cfaFieldClassName}
            value={search}
            placeholder={copy.searchPlaceholder}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className={cfaLabelClassName}>
          {copy.moduleFilterLabel}
          <select
            className={cfaFieldClassName}
            value={moduleId}
            onChange={(event) => setModuleId(event.target.value)}
          >
            <option value="">{copy.allModulesLabel}</option>
            {syllabus.modules.map((module) => (
              <option key={module.id} value={module.id}>
                {module.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex min-h-11 items-center gap-2 font-body text-sm">
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(event) => setFlaggedOnly(event.target.checked)}
            className="h-4 w-4 accent-[var(--primary)]"
          />
          {copy.flaggedOnlyLabel}
        </label>
        <p className={cfaMutedClassName}>
          {partCount === rows.length
            ? fill(copy.countLabel, { count: rows.length })
            : fill(copy.countWithPartsLabel, { count: rows.length, parts: partCount })}
        </p>
      </div>

      {rows.length === 0 ? (
        <p className={cfaMutedClassName}>{copy.emptyLabel}</p>
      ) : (
        <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
          {rows.map((row) =>
            row.kind === 'question' ? (
              <li key={row.key}>
                <QuestionRow
                  question={row.question}
                  flagged={flagged.has(row.question.id)}
                  deck={decks.get(row.question.id)}
                  attempts={counts[row.question.id] ?? 0}
                />
              </li>
            ) : (
              <li key={row.key}>
                <GroupRow
                  parts={row.parts}
                  matched={row.matched}
                  flagged={flagged}
                  decks={decks}
                  counts={counts}
                />
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}

const rowClassName =
  'block space-y-1 px-3 py-3 hover:bg-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--primary)]';

function questionHref(id: string) {
  return `/labs/cfa/questions/${encodeURIComponent(id)}`;
}

function RowMeta({ question, attempts }: { question: CfaQuestion; attempts: number }) {
  const { syllabus } = useCfa();
  return (
    <p className="font-body text-xs text-[var(--mono-500)]">
      {moduleName(syllabus, question.module)} ·{' '}
      {readingName(syllabus, question.module, question.reading)}
      {attempts ? ` · ${attempts}×` : ''}
    </p>
  );
}

function Badges({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span key={item} className={cfaBadgeClassName}>
          {item}
        </span>
      ))}
    </div>
  );
}

function QuestionRow({
  question,
  flagged,
  deck,
  attempts,
}: {
  question: CfaQuestion;
  flagged: boolean;
  deck: CfaReviewState | undefined;
  attempts: number;
}) {
  const badges = [
    flagged ? cfa.common.flaggedBadge : null,
    deck ? fill(cfa.bank.deckBadgeLabel, { box: deck.box }) : null,
    question.explanationIsAiDrafted && question.explanation ? cfa.common.aiDraftedBadge : null,
  ].filter((item): item is string => item !== null);
  return (
    <Link href={questionHref(question.id)} className={rowClassName}>
      <p className="font-body text-sm text-[var(--foreground)]">{stemPreview(question.stem)}</p>
      <RowMeta question={question} attempts={attempts} />
      <Badges items={badges} />
    </Link>
  );
}

/**
 * One row for a Question group: the first part's stem preview, a parts badge,
 * badges summed or combined across parts, and a chip per part. Chips for
 * parts that match the filters are marked.
 */
function GroupRow({
  parts,
  matched,
  flagged,
  decks,
  counts,
}: {
  parts: CfaQuestion[];
  matched: Set<string>;
  flagged: Set<string>;
  decks: Map<string, CfaReviewState>;
  counts: Record<string, number>;
}) {
  const copy = cfa.bank;
  const first = parts[0];
  const inDeck = parts.filter((part) => decks.has(part.id)).length;
  const attempts = parts.reduce((total, part) => total + (counts[part.id] ?? 0), 0);
  const allMatch = matched.size === parts.length;
  const badges = [
    fill(copy.partsBadgeLabel, { count: parts.length }),
    parts.some((part) => flagged.has(part.id)) ? cfa.common.flaggedBadge : null,
    inDeck ? fill(copy.groupDeckBadgeLabel, { count: inDeck }) : null,
    parts.some((part) => part.explanationIsAiDrafted && part.explanation)
      ? cfa.common.aiDraftedBadge
      : null,
  ].filter((item): item is string => item !== null);
  return (
    <div className="space-y-2 px-3 py-3">
      <Link
        href={questionHref(first.id)}
        className="block space-y-1 rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
      >
        <p className="font-body text-sm text-[var(--foreground)]">{stemPreview(first.stem)}</p>
      </Link>
      <RowMeta question={first} attempts={attempts} />
      <Badges items={badges} />
      <ul className="flex flex-wrap gap-1.5" aria-label={fill(copy.partsBadgeLabel, { count: parts.length })}>
        {parts.map((part, index) => {
          const label = fill(copy.partChipLabel, { part: part.groupPart ?? partLetter(index) });
          const isMatch = !allMatch && matched.has(part.id);
          return (
            <li key={part.id}>
              <Link
                href={questionHref(part.id)}
                data-matched={isMatch || undefined}
                className={cn(
                  'inline-flex min-h-9 items-center rounded-full border px-3 font-body text-xs',
                  isMatch
                    ? 'border-[var(--primary)] bg-[color-mix(in_oklab,var(--primary)_12%,transparent)] font-medium text-[var(--primary)]'
                    : 'border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]',
                )}
              >
                {label}
                {isMatch ? <span className="sr-only"> ({copy.partMatchedLabel})</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
