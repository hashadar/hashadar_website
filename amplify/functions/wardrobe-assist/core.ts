/** Pure helpers for the wardrobe-assist function; no AWS clients, so Vitest covers them. */

const JOB_ID = /^[A-Za-z0-9_-]{8,80}$/;
const ITEM_ID = /^[A-Za-z0-9_-]{1,80}$/;
const IMAGE_KEY = /^items\/[A-Za-z0-9_-]{1,80}\/[A-Za-z0-9_-]{1,80}\.(png|jpe?g|webp)$/;

export type Job =
  | { task: 'tag'; jobId: string; imageKey: string }
  | { task: 'link'; jobId: string; itemId: string; url: string };

export function parseJob(input: {
  jobId?: unknown;
  task?: unknown;
  itemId?: unknown;
  imageKey?: unknown;
  url?: unknown;
}): { ok: true; job: Job } | { ok: false; jobId: string | null; message: string } {
  const jobId = typeof input.jobId === 'string' && JOB_ID.test(input.jobId) ? input.jobId : null;
  if (!jobId) return { ok: false, jobId, message: 'Invalid job id.' };
  if (input.task === 'tag') {
    if (typeof input.imageKey !== 'string' || !IMAGE_KEY.test(input.imageKey)) {
      return { ok: false, jobId, message: 'Invalid image.' };
    }
    return { ok: true, job: { task: 'tag', jobId, imageKey: input.imageKey } };
  }
  if (input.task === 'link') {
    if (typeof input.itemId !== 'string' || !ITEM_ID.test(input.itemId)) {
      return { ok: false, jobId, message: 'Invalid item.' };
    }
    if (typeof input.url !== 'string' || input.url.length > 2000) {
      return { ok: false, jobId, message: 'Invalid link.' };
    }
    return { ok: true, job: { task: 'link', jobId, itemId: input.itemId, url: input.url.trim() } };
  }
  return { ok: false, jobId, message: 'Unknown task.' };
}

export const TAG_PROMPT = [
  'This is a photo of one piece of clothing, shoes or an accessory.',
  'Reply with only a JSON object with these keys:',
  '"name": a short plain name such as "Navy merino crew-neck";',
  '"category": one of "top" (t-shirts, shirts), "layer" (jumpers, hoodies, cardigans), "bottom", "outerwear" (coats, jackets), "shoes", "accessory", "other";',
  '"colours": up to three plain colour names, main colour first;',
  '"pattern": "plain", "striped", "checked" or another short word;',
  '"brand": only if a logo or label is clearly visible, otherwise "";',
  '"warmth": 1 (light), 2 (medium) or 3 (warm).',
].join('\n');

export function buildTagBody(mediaType: string, base64: string) {
  return {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: 400,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
          { type: 'text', text: TAG_PROMPT },
        ],
      },
    ],
  };
}

/** The first JSON object in the model's reply. */
export function replyJson(reply: unknown): unknown {
  const content = (reply as { content?: Array<{ type?: string; text?: string }> })?.content;
  const text = (content ?? []).map((part) => (part.type === 'text' ? part.text : '')).join('');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('The model reply could not be read.');
  return JSON.parse(text.slice(start, end + 1));
}

export function mediaTypeForKey(key: string): string {
  if (key.endsWith('.png')) return 'image/png';
  if (key.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}
