import { toAlpha, toModelInput, visibleBox } from './mask';

const MAX_EDGE = 1400;
const MODEL_SIZE = 320;
const MODEL_URL = '/models/u2netp.onnx';

function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('This browser cannot process images.');
  return { canvas, context };
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Image could not be saved.'))),
      type,
      0.88,
    ),
  );
}

async function decode(file: Blob) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const drawn = canvasOf(width, height);
  drawn.context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return { ...drawn, width, height };
}

type Session = {
  run(input: Float32Array): Promise<ArrayLike<number>>;
};

let session: Promise<Session> | null = null;

/** Loads the model once; the first photo pays the download. */
function loadSession(): Promise<Session> {
  session ??= (async () => {
    const ort = await import('onnxruntime-web/wasm');
    ort.env.wasm.wasmPaths = '/ort/';
    ort.env.wasm.numThreads = 1;
    const model = await ort.InferenceSession.create(MODEL_URL);
    return {
      async run(input: Float32Array) {
        const tensor = new ort.Tensor('float32', input, [1, 3, MODEL_SIZE, MODEL_SIZE]);
        const result = await model.run({ [model.inputNames[0]]: tensor });
        return result[model.outputNames[0]].data as Float32Array;
      },
    };
  })().catch((error) => {
    session = null;
    throw error;
  });
  return session;
}

export type PreparedImage = {
  /** Resized photo as taken. */
  original: Blob;
  /** Background removed; null when removal failed or was not needed. */
  cutout: Blob | null;
};

/**
 * Resizes a photo and removes its background in the browser. A picture that is
 * already a cut-out (has clear pixels) is kept as it is.
 */
export async function prepareImage(file: Blob): Promise<PreparedImage> {
  const { canvas, context, width, height } = await decode(file);
  const pixels = context.getImageData(0, 0, width, height);
  for (let i = 3; i < pixels.data.length; i += 4) {
    if (pixels.data[i] < 250) {
      return { original: await toBlob(canvas, 'image/webp'), cutout: null };
    }
  }
  const original = await toBlob(canvas, 'image/webp');

  try {
    const small = canvasOf(MODEL_SIZE, MODEL_SIZE);
    small.context.drawImage(canvas, 0, 0, MODEL_SIZE, MODEL_SIZE);
    const model = await loadSession();
    const alpha = toAlpha(
      await model.run(
        toModelInput(small.context.getImageData(0, 0, MODEL_SIZE, MODEL_SIZE).data, MODEL_SIZE),
      ),
    );

    // Upscale the mask by drawing it as an image, which smooths the edges.
    const mask = canvasOf(MODEL_SIZE, MODEL_SIZE);
    const maskPixels = mask.context.createImageData(MODEL_SIZE, MODEL_SIZE);
    alpha.forEach((value, i) => {
      maskPixels.data[i * 4 + 3] = value;
    });
    mask.context.putImageData(maskPixels, 0, 0);
    context.globalCompositeOperation = 'destination-in';
    context.drawImage(mask.canvas, 0, 0, width, height);

    const box = visibleBox(context.getImageData(0, 0, width, height).data, width, height);
    if (!box) return { original, cutout: null };
    const cropped = canvasOf(box.width, box.height);
    cropped.context.drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height);
    return { original, cutout: await toBlob(cropped.canvas, 'image/webp') };
  } catch (error) {
    console.warn('Background removal failed; keeping the original photo.', error);
    return { original, cutout: null };
  }
}
