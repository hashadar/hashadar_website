import { createAmplifyWardrobeStore, WARDROBE_BUCKET, type WardrobeDataClient } from './amplify-store';
import { createDemoWardrobeStore } from './demo-store';
import type { WardrobeStore } from './types';

/** Made-up in-memory data for local development only; never in a production build. */
export const isWardrobeDemo =
  process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_WARDROBE_DEMO === '1';

function isNotFound(error: unknown): boolean {
  const record = error as { name?: string; message?: string; $metadata?: { httpStatusCode?: number } };
  return (
    record.name === 'NoSuchKey' ||
    record.name === 'NotFound' ||
    record.$metadata?.httpStatusCode === 404 ||
    /not ?found|does not exist|nosuchkey/i.test(record.message ?? '')
  );
}

export async function createDefaultWardrobeStore(): Promise<WardrobeStore> {
  if (isWardrobeDemo) return createDemoWardrobeStore();
  const [{ generateClient }, storage] = await Promise.all([
    import('aws-amplify/data'),
    import('aws-amplify/storage'),
  ]);
  const options = { bucket: WARDROBE_BUCKET };
  return createAmplifyWardrobeStore({
    client: generateClient() as unknown as WardrobeDataClient,
    files: {
      async upload(path, blob) {
        await storage.uploadData({
          path,
          data: blob,
          options: { ...options, contentType: blob.type },
        }).result;
      },
      async url(path) {
        return (await storage.getUrl({ path, options })).url.toString();
      },
      async readText(path) {
        try {
          const { body } = await storage.downloadData({ path, options }).result;
          return await body.text();
        } catch (error) {
          // The result file does not exist until the job has finished.
          if (isNotFound(error)) return null;
          throw error;
        }
      },
      async remove(path) {
        await storage.remove({ path, options });
      },
    },
  });
}
