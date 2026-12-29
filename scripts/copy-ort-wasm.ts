/**
 * Copies the ONNX Runtime WebAssembly files into public/ort so the browser can
 * load them from this site (Wardrobe background removal). Runs before dev/build.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const from = path.join(process.cwd(), 'node_modules', 'onnxruntime-web', 'dist');
const to = path.join(process.cwd(), 'public', 'ort');

mkdirSync(to, { recursive: true });
for (const file of ['ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs']) {
  copyFileSync(path.join(from, file), path.join(to, file));
}
