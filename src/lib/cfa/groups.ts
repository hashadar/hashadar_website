import { shuffle, type Rng } from '@/lib/cfa/random';
import type { CfaQuestion, CfaQuestionInput } from '@/lib/cfa/types';

/**
 * Question groups (docs/cfa/CONTEXT.md): the parts of one multi-part question
 * (1a, 1b, 1c) share a `groupId` and are ordered by `groupOrder`. Each part is
 * a full Question whose stem repeats the shared scenario.
 */

type GroupFields = Pick<CfaQuestion, 'id' | 'groupId' | 'groupOrder' | 'createdAt'>;

/** Default part label for the part at `index` (0 → "a"). */
export function partLetter(index: number): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  return letters[index] ?? String(index + 1);
}

/** Order parts within a group: `groupOrder`, then creation time, then id. */
export function compareGroupOrder(a: GroupFields, b: GroupFields): number {
  const orderA = a.groupOrder ?? Number.POSITIVE_INFINITY;
  const orderB = b.groupOrder ?? Number.POSITIVE_INFINITY;
  if (orderA !== orderB) return orderA < orderB ? -1 : 1;
  return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

/** Every group in the bank, keyed by `groupId`, parts in order. */
export function groupIndex<T extends GroupFields>(
  questions: readonly T[],
): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const question of questions) {
    if (!question.groupId) continue;
    const list = groups.get(question.groupId) ?? [];
    list.push(question);
    groups.set(question.groupId, list);
  }
  for (const list of groups.values()) list.sort(compareGroupOrder);
  return groups;
}

/** The parts of `question`'s group in order (itself included); `[question]` when standalone. */
export function questionGroup<T extends GroupFields>(
  question: T,
  questions: readonly T[],
): T[] {
  if (!question.groupId) return [question];
  const parts = questions
    .filter((item) => item.groupId === question.groupId)
    .sort(compareGroupOrder);
  return parts.some((item) => item.id === question.id) ? parts : [question, ...parts];
}

/**
 * Take Questions from `ordered` until at least `count` are taken. Reaching any
 * part of a group takes the whole group, in order (from `groups`, so parts
 * outside `ordered` come too). Each part counts as one Question, so the result
 * can exceed `count` by up to group size − 1. Ids in `taken` are skipped and
 * every Question taken is added to it.
 */
export function takeWithGroups<T extends GroupFields>(
  ordered: readonly T[],
  count: number,
  groups: ReadonlyMap<string, readonly T[]>,
  taken: Set<string> = new Set(),
): T[] {
  const result: T[] = [];
  for (const question of ordered) {
    if (result.length >= count) break;
    if (taken.has(question.id)) continue;
    const unit = (question.groupId && groups.get(question.groupId)) || [question];
    for (const part of unit) {
      if (taken.has(part.id)) continue;
      taken.add(part.id);
      result.push(part);
    }
  }
  return result;
}

/**
 * Shuffle a Set while keeping each group's parts adjacent and in order.
 * Without groups this is exactly `shuffle(questions, rng)`.
 */
export function shuffleKeepingGroups<T extends GroupFields>(
  questions: readonly T[],
  rng: Rng = Math.random,
): T[] {
  const blocks: T[][] = [];
  const blockByGroup = new Map<string, T[]>();
  for (const question of questions) {
    const existing = question.groupId ? blockByGroup.get(question.groupId) : undefined;
    if (existing) {
      existing.push(question);
      continue;
    }
    const block = [question];
    blocks.push(block);
    if (question.groupId) blockByGroup.set(question.groupId, block);
  }
  for (const block of blocks) block.sort(compareGroupOrder);
  return shuffle(blocks, rng).flat();
}

// ---------------------------------------------------------------------------
// Extending and tidying groups (Add part, reorder, relabel, detach).
// ---------------------------------------------------------------------------

/** The group fields of one Question. */
export type GroupPlacement = Pick<CfaQuestion, 'groupId' | 'groupOrder' | 'groupPart'>;

/** A Question's save payload with its group fields replaced; nothing else changes. */
export function withGroupFields(
  question: CfaQuestion,
  fields: GroupPlacement,
): CfaQuestionInput {
  return {
    module: question.module,
    reading: question.reading,
    los: question.los,
    stem: question.stem,
    options: question.options,
    answer: question.answer,
    explanation: question.explanation,
    explanationIsAiDrafted: question.explanationIsAiDrafted,
    calculator: question.calculator,
    source: question.source,
    screenshotKeys: question.screenshotKeys,
    groupId: fields.groupId,
    groupOrder: fields.groupId ? fields.groupOrder : null,
    groupPart: fields.groupId ? fields.groupPart : null,
  };
}

/** A part label in the form the bank stores it: trimmed, lower case. */
export function normalisePart(label: string | null | undefined): string {
  return (label ?? '').trim().toLowerCase();
}

/**
 * The label for a new part. Keeps `wanted` (e.g. the letter Extraction read)
 * when it is free in `taken`; otherwise the first free letter from "a".
 * `changed` is true when `wanted` was given but already taken.
 */
export function nextFreePart(
  taken: Iterable<string>,
  wanted?: string | null,
): { part: string; changed: boolean } {
  const used = new Set([...taken].map(normalisePart));
  const preferred = normalisePart(wanted);
  if (preferred && !used.has(preferred)) return { part: preferred, changed: false };
  for (let index = 0; ; index += 1) {
    const letter = partLetter(index);
    if (!used.has(letter)) return { part: letter, changed: Boolean(preferred) };
  }
}

/** Labels in use in a group, with `partLetter` for parts that have none. */
export function usedParts(parts: readonly Pick<CfaQuestion, 'groupPart'>[]): string[] {
  return parts.map((part, index) => normalisePart(part.groupPart) || partLetter(index));
}

export type AddPartsPlan = {
  /** The group the new parts join (the target's, or a new one). */
  groupId: string;
  /** Group fields to save on the target first when it is standalone; else null. */
  promote: GroupPlacement | null;
  /** The group's parts before any new part is added, in order. */
  existing: CfaQuestion[];
  /** `groupOrder` for the first new part. */
  nextOrder: number;
};

/**
 * How new parts join `target`'s group. A standalone target is promoted to
 * part (a) of a new group (keeping its id, so its history stays); new parts
 * go after the current last part.
 */
export function planAddParts(
  target: CfaQuestion,
  questions: readonly CfaQuestion[],
  newGroupId: () => string,
): AddPartsPlan {
  const existing = questionGroup(target, questions);
  if (!target.groupId) {
    const groupId = newGroupId();
    return {
      groupId,
      promote: { groupId, groupOrder: 0, groupPart: normalisePart(target.groupPart) || 'a' },
      existing,
      nextOrder: 1,
    };
  }
  const maxOrder = existing.reduce(
    (max, part, index) => Math.max(max, part.groupOrder ?? index),
    -1,
  );
  return { groupId: target.groupId, promote: null, existing, nextOrder: maxOrder + 1 };
}

/** A group-field change for one Question. */
export type GroupChange = { question: CfaQuestion; fields: GroupPlacement };

function placementOf(question: CfaQuestion): GroupPlacement {
  return {
    groupId: question.groupId,
    groupOrder: question.groupOrder,
    groupPart: question.groupPart,
  };
}

function changesFor(parts: readonly CfaQuestion[], next: GroupPlacement[]): GroupChange[] {
  return parts
    .map((question, index) => ({ question, fields: next[index] }))
    .filter(({ question, fields }) => {
      const current = placementOf(question);
      return (
        current.groupId !== fields.groupId ||
        current.groupOrder !== fields.groupOrder ||
        current.groupPart !== fields.groupPart
      );
    });
}

/**
 * Move one part up (-1) or down (+1). Every part gets `groupOrder` 0..n-1 in
 * the new order, and a part without a label gets the letter it showed as;
 * only the parts that change are returned. Labels stay with their parts.
 */
export function movePart(
  parts: readonly CfaQuestion[],
  questionId: string,
  direction: -1 | 1,
): GroupChange[] {
  const from = parts.findIndex((part) => part.id === questionId);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= parts.length) return [];
  const labels = usedParts(parts);
  const order = parts.map((part, index) => ({ part, label: labels[index] }));
  [order[from], order[to]] = [order[to], order[from]];
  return changesFor(
    order.map((item) => item.part),
    order.map((item, index) => ({
      groupId: item.part.groupId,
      groupOrder: index,
      groupPart: item.label,
    })),
  );
}

export type RelabelResult =
  | { ok: true; changes: GroupChange[] }
  | { ok: false; reason: 'taken' };

/**
 * Set a part's label. Empty falls back to the part's letter by position;
 * a label another part already uses is refused.
 */
export function relabelPart(
  parts: readonly CfaQuestion[],
  questionId: string,
  label: string,
): RelabelResult {
  const index = parts.findIndex((part) => part.id === questionId);
  if (index === -1) return { ok: true, changes: [] };
  const next = normalisePart(label) || partLetter(index);
  const labels = usedParts(parts);
  if (labels.some((used, other) => other !== index && used === next)) {
    return { ok: false, reason: 'taken' };
  }
  const target = parts[index];
  return {
    ok: true,
    changes: changesFor([target], [{ ...placementOf(target), groupPart: next }]),
  };
}

const STANDALONE: GroupPlacement = { groupId: null, groupOrder: null, groupPart: null };

/**
 * Make one part standalone. When only one part would be left, that part is
 * made standalone too: a group of one is not a group.
 */
export function detachPart(parts: readonly CfaQuestion[], questionId: string): GroupChange[] {
  const target = parts.find((part) => part.id === questionId);
  if (!target) return [];
  const rest = parts.filter((part) => part.id !== questionId);
  const detached = rest.length === 1 ? [target, rest[0]] : [target];
  return changesFor(detached, detached.map(() => STANDALONE));
}

// ---------------------------------------------------------------------------
// Questions tab rows.
// ---------------------------------------------------------------------------

export type BankRow<T extends GroupFields> =
  | { kind: 'question'; key: string; question: T }
  | {
      kind: 'group';
      key: string;
      groupId: string;
      /** Every part of the group, in order (also those that did not match). */
      parts: T[];
      /** Ids of the parts that matched the filters. */
      matched: Set<string>;
    };

/**
 * Rows for the Questions tab: a standalone Question is one row; a group is
 * one row holding all its parts, shown when any part matches. Rows sort by
 * their newest Question first.
 */
export function bankRows<T extends GroupFields>(
  questions: readonly T[],
  matches: (question: T) => boolean,
): BankRow<T>[] {
  const groups = groupIndex(questions);
  const rows: Array<{ row: BankRow<T>; newest: string }> = [];
  const seen = new Set<string>();
  for (const question of questions) {
    const parts = question.groupId ? groups.get(question.groupId) : undefined;
    if (!parts || parts.length < 2) {
      if (matches(question)) {
        rows.push({
          row: { kind: 'question', key: question.id, question },
          newest: question.createdAt,
        });
      }
      continue;
    }
    const groupId = question.groupId as string;
    if (seen.has(groupId)) continue;
    seen.add(groupId);
    const matched = new Set(parts.filter(matches).map((part) => part.id));
    if (matched.size === 0) continue;
    rows.push({
      row: { kind: 'group', key: `group:${groupId}`, groupId, parts, matched },
      newest: parts.reduce(
        (latest, part) => (part.createdAt > latest ? part.createdAt : latest),
        '',
      ),
    });
  }
  return rows
    .sort((a, b) => b.newest.localeCompare(a.newest) || a.row.key.localeCompare(b.row.key))
    .map((item) => item.row);
}
