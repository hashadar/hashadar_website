import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import type { Schema } from '../../data/resource';
import { buildTagBody, mediaTypeForKey, parseJob, replyJson, type Job } from './core';
import { fetchPublic, IMAGE_EXTENSIONS, parseProduct, type Product } from './link';

const bedrock = new BedrockRuntimeClient({
  region: process.env.BEDROCK_REGION ?? process.env.AWS_REGION,
});
const s3 = new S3Client({});

/** Set by Amplify when the function is granted access to `wardrobeImages`. */
const BUCKET_ENV = 'WARDROBE_IMAGES_BUCKET_NAME';

const put = (bucket: string, key: string, body: Buffer | string, contentType: string) =>
  s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));

async function tag(bucket: string, job: Extract<Job, { task: 'tag' }>) {
  const object = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: job.imageKey }));
  if (!object.Body) throw new Error('The photo could not be read.');
  const base64 = Buffer.from(await object.Body.transformToByteArray()).toString('base64');
  const response = await bedrock.send(
    new InvokeModelCommand({
      modelId: process.env.BEDROCK_MODEL_ID,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(buildTagBody(mediaTypeForKey(job.imageKey), base64)),
    }),
  );
  return replyJson(JSON.parse(new TextDecoder().decode(response.body)));
}

async function link(bucket: string, job: Extract<Job, { task: 'link' }>) {
  const page = await fetchPublic(job.url);
  // The link may be a picture itself.
  const product: Product = page.contentType.startsWith('image/')
    ? { images: [] }
    : parseProduct(page.body.toString('utf8'), page.url);
  const pictures = page.contentType.startsWith('image/')
    ? [page]
    : await Promise.all(product.images.map((url) => fetchPublic(url).catch(() => null)));

  const imageKeys: string[] = [];
  for (const picture of pictures) {
    const extension = picture && IMAGE_EXTENSIONS[picture.contentType];
    if (!picture || !extension) continue;
    const key = `items/${job.itemId}/shop-${imageKeys.length + 1}.${extension}`;
    await put(bucket, key, picture.body, picture.contentType);
    imageKeys.push(key);
  }
  return { name: product.name, brand: product.brand, imageKeys };
}

/** Async (Event) invocation from `startWardrobeAssist`; the client polls for the result. */
export const handler: Schema['startWardrobeAssist']['functionHandler'] = async (event) => {
  const bucket = process.env[BUCKET_ENV];
  if (!bucket) {
    console.error('wardrobe-assist: bucket env var missing');
    return;
  }
  const parsed = parseJob(event.arguments);
  const write = (jobId: string, result: Record<string, unknown>) =>
    put(bucket, `jobs/${jobId}.json`, JSON.stringify(result), 'application/json');

  if (!parsed.ok) {
    if (parsed.jobId) await write(parsed.jobId, { status: 'error', message: parsed.message });
    return;
  }
  const { job } = parsed;
  try {
    const output = job.task === 'tag' ? await tag(bucket, job) : await link(bucket, job);
    await write(job.jobId, { status: 'done', output });
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 300) : 'The job failed.';
    console.error('wardrobe-assist failed', { task: job.task, message });
    await write(job.jobId, { status: 'error', message });
  }
};
