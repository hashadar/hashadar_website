/** Pure pixel maths for background removal. */

/** u2netp input: NCHW float32, scaled by the image maximum then ImageNet-normalised. */
export function toModelInput(rgba: Uint8ClampedArray, size: number): Float32Array {
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  const pixels = size * size;
  let max = 1;
  for (let i = 0; i < pixels; i++) {
    max = Math.max(max, rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
  }
  const out = new Float32Array(pixels * 3);
  for (let i = 0; i < pixels; i++) {
    for (let c = 0; c < 3; c++) {
      out[c * pixels + i] = (rgba[i * 4 + c] / max - mean[c]) / std[c];
    }
  }
  return out;
}

/** Stretches the raw model output to 0–255 alpha, snapping faint haze to clear. */
export function toAlpha(raw: ArrayLike<number>): Uint8ClampedArray {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < raw.length; i++) {
    min = Math.min(min, raw[i]);
    max = Math.max(max, raw[i]);
  }
  const range = max - min || 1;
  const out = new Uint8ClampedArray(raw.length);
  for (let i = 0; i < raw.length; i++) {
    const value = (raw[i] - min) / range;
    out[i] = value < 0.1 ? 0 : value > 0.9 ? 255 : Math.round(((value - 0.1) / 0.8) * 255);
  }
  return out;
}

export type Box = { x: number; y: number; width: number; height: number };

/** Bounding box of visible pixels, with a small margin; null when nothing is visible. */
export function visibleBox(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  margin = 0.03,
): Box | null {
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] > 16) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
    }
  }
  if (x1 < 0) return null;
  const pad = Math.round(Math.max(width, height) * margin);
  const x = Math.max(0, x0 - pad);
  const y = Math.max(0, y0 - pad);
  return {
    x,
    y,
    width: Math.min(width, x1 + 1 + pad) - x,
    height: Math.min(height, y1 + 1 + pad) - y,
  };
}
