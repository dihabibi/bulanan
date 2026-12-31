// Membaca tulisan di foto nota langsung di perangkat (Tesseract). Pertama kali dipakai mengunduh sekitar 4 MB, sesudahnya tersimpan.
export const bisaBaca = typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined';
const D = new URL('ocr/', document.baseURI.replace(/[?#].*$/, '')).href;
let mesin = null, lapor = () => {};
const skrip = src => new Promise((y, n) => { if (window.Tesseract) return y(); const s = document.createElement('script'); s.src = src; s.onload = y; s.onerror = () => { s.remove(); n(new Error('Pembaca nota belum terunduh. Periksa internetmu, lalu coba lagi.')); }; document.head.appendChild(s); });
export function siapkan() {
  if (!mesin) mesin = (async () => {
    await skrip(D + 'tesseract.min.js'); const w = await window.Tesseract.createWorker('ind', 1, { workerPath: D + 'worker.min.js', corePath: D, langPath: D, workerBlobURL: false, logger: m => m.status === 'recognizing text' && lapor(m.progress) });
    await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1', user_defined_dpi: '200' }); return w;
  })().catch(e => { mesin = null; throw e instanceof Error ? e : new Error('Pembaca nota belum bisa dibuka. Coba lagi.'); });
  return mesin;
}
const kanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }, baca2d = c => c.getContext('2d', { willReadFrequently: true });
const abu = c => { const p = baca2d(c).getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height); for (let i = 0; i < g.length; i++) g[i] = (p[i * 4] * 77 + p[i * 4 + 1] * 151 + p[i * 4 + 2] * 28) >> 8; return g; };
// Hitam putih dengan ambang yang mengikuti terang sekitarnya, jadi bayangan tangan tidak ikut terbaca. 1 = tinta.
function tinta(g, w, h, r) {
  const I = new Float64Array((w + 1) * (h + 1)), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
  for (let y = 0; y < h; y++) { const a = Math.max(0, y - r), b = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const l = Math.max(0, x - r), q = Math.min(w, x + r + 1), m = (I[b * (w + 1) + q] - I[a * (w + 1) + q] - I[b * (w + 1) + l] + I[a * (w + 1) + l]) / ((b - a) * (q - l)); if (g[y * w + x] < m * 0.86 - 2) o[y * w + x] = 1; } } return o;
}
// Mencari kertasnya: daerah terang terbesar yang menyambung. Meja di sekelilingnya dibuang.
function kertas(src, w0, h0) {
  const k = 320 / Math.max(w0, h0), c = kanvas(w0 * k, h0 * k), w = c.width, h = c.height; baca2d(c).drawImage(src, 0, 0, w, h); const g = abu(c), H = new Float64Array(256); for (const v of g) H[v]++;
  let n = g.length, sum = 0; H.forEach((v, i) => { sum += i * v; }); let wb = 0, sb = 0, best = 0, t = 128; for (let i = 0; i < 256; i++) { wb += H[i]; if (!wb || wb === n) continue; sb += i * H[i]; const d = sb / wb - (sum - sb) / (n - wb), v = wb * (n - wb) * d * d; if (v > best) { best = v; t = i; } }
  const seen = new Uint8Array(n); let top = null; for (let i = 0; i < n; i++) { if (seen[i] || g[i] <= t) continue; const q = [i]; seen[i] = 1; let a = w, b = 0, e = h, f = 0, m = 0; while (q.length) { const j = q.pop(), x = j % w, y = (j / w) | 0; m++; if (x < a) a = x; if (x > b) b = x; if (y < e) e = y; if (y > f) f = y; for (const z of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (z >= 0 && z < n && !seen[z] && g[z] > t) { seen[z] = 1; q.push(z); } } if (!top || m > top.m) top = { m, a, b, e, f }; }
  if (!top || top.m < n * 0.12) return [0, 0, w0, h0]; const u = 3; return [Math.max(0, top.a - u) / k, Math.max(0, top.e - u) / k, Math.min(w, top.b - top.a + 2 * u) / k, Math.min(h, top.f - top.e + 2 * u) / k];
}
// Kemiringan tulisan: sudut yang membuat baris-barisnya paling rapi.
function miring(c) {
  const k = Math.min(1, 640 / Math.max(c.width, c.height)), d = kanvas(c.width * k, c.height * k), w = d.width, h = d.height; baca2d(d).drawImage(c, 0, 0, w, h); const o = tinta(abu(d), w, h, 10), P = []; for (let y = 4; y < h - 4; y++) for (let x = Math.round(w * 0.12); x < w * 0.88; x++) if (o[y * w + x]) P.push(x - w / 2, y);
  let best = -1, sudut = 0; const nilai = a => { const s = Math.tan((a * Math.PI) / 180), R = new Float64Array(h + 200); for (let i = 0; i < P.length; i += 2) R[Math.round(P[i + 1] - P[i] * s) + 100]++; let v = 0; for (let i = 1; i < R.length; i++) v += (R[i] - R[i - 1]) ** 2; return v; };
  for (let a = -9; a <= 9; a += 0.5) { const v = nilai(a); if (v > best) { best = v; sudut = a; } } for (let a = sudut - 0.4; a <= sudut + 0.41; a += 0.2) { const v = nilai(a); if (v > best) { best = v; sudut = a; } } return sudut;
}
function siapkanGambar(src, w0, h0) {
  const [x, y, bw, bh] = kertas(src, w0, h0), k = Math.min(2.4, 1700 / Math.max(bw, bh)), a = kanvas(bw * k, bh * k), xa = baca2d(a); xa.imageSmoothingQuality = 'high'; xa.drawImage(src, x, y, bw, bh, 0, 0, a.width, a.height);
  const s = miring(a); let c = a; if (Math.abs(s) >= 0.3) { c = kanvas(a.width, a.height); const z = baca2d(c); z.fillStyle = '#fff'; z.fillRect(0, 0, c.width, c.height); z.translate(c.width / 2, c.height / 2); z.rotate((-s * Math.PI) / 180); z.drawImage(a, -a.width / 2, -a.height / 2); }
  const w = c.width, h = c.height, o = tinta(abu(c), w, h, Math.max(14, Math.round(Math.max(w, h) / 45))), z = baca2d(c), d = z.createImageData(w, h); for (let i = 0; i < o.length; i++) { const v = o[i] ? 0 : 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } z.putImageData(d, 0, 0); return c;
}
export async function gambarDari(berkas) { // File dari galeri, sudah ditegakkan sesuai arah fotonya
  if (window.createImageBitmap) try { return await createImageBitmap(berkas, { imageOrientation: 'from-image' }); } catch {}
  const u = URL.createObjectURL(berkas), i = new Image(); await new Promise((y, n) => { i.onload = y; i.onerror = () => n(new Error('Foto ini tidak bisa dibuka.')); i.src = u; }); URL.revokeObjectURL(u); return i;
}
export async function bacaFoto(gambar, maju = () => {}) {
  lapor = maju; const w = await siapkan(), c = siapkanGambar(gambar, gambar.naturalWidth || gambar.videoWidth || gambar.width, gambar.naturalHeight || gambar.videoHeight || gambar.height);
  const { data } = await w.recognize(c, {}, { blocks: true, text: false }), l = []; for (const b of data.blocks || []) for (const p of b.paragraphs) for (const x of p.lines) l.push({ t: x.text, y: x.confidence }); if (window.__lihatNota) window.__lihatNota(l, c); return l;
}
