// Menyalin pembaca nota ke public/ocr, supaya dilayani dari situs sendiri. Fotonya dibaca di perangkat, tidak dikirim ke mana pun.
import { copyFileSync, mkdirSync } from 'node:fs';
const D = 'public/ocr/', N = 'node_modules/'; mkdirSync(D, { recursive: true });
for (const f of ['tesseract.js/dist/tesseract.min.js', 'tesseract.js/dist/worker.min.js', 'tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', '@tesseract.js-data/ind/4.0.0_best_int/ind.traineddata.gz']) copyFileSync(N + f, D + f.split('/').pop());
