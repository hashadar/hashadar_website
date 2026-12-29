import { CATEGORIES, type Category, type TagSuggestion } from './types';

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

/** Keeps only well-formed fields from a model reply; never trusts it wholesale. */
export function parseTagSuggestion(value: unknown): TagSuggestion {
  if (!value || typeof value !== 'object') return {};
  const raw = value as Record<string, unknown>;
  const out: TagSuggestion = {};
  if (text(raw.name, 80)) out.name = text(raw.name, 80);
  if ((CATEGORIES as readonly unknown[]).includes(raw.category)) {
    out.category = raw.category as Category;
  }
  if (Array.isArray(raw.colours)) {
    const colours = raw.colours.map((c) => text(c, 30).toLowerCase()).filter(Boolean);
    if (colours.length) out.colours = colours.slice(0, 4);
  }
  if (text(raw.pattern, 40)) out.pattern = text(raw.pattern, 40);
  if (text(raw.brand, 60)) out.brand = text(raw.brand, 60);
  if (raw.warmth === 1 || raw.warmth === 2 || raw.warmth === 3) out.warmth = raw.warmth;
  return out;
}
