// Mengubah teks hasil baca nota menjadi daftar barang. Pembaca gambarnya sendiri ada di src/alat/ocr.web.js.
import { tebak } from './catat.js';

// Pembaca gambar sering menukar huruf dan angka yang mirip: "l4.5OO" -> 14.500
const betul = t => t.replace(/[oOQD]/g, '0').replace(/[lI|!]/g, '1').replace(/[sS]/g, '5').replace(/[bB]/g, '8').replace(/[zZ]/g, '2');
const HARGA = /(?:^|[\s:=])(?:rp\.?\s*)?([\doOQlI|sSBzZ]{1,3}(?:[.,]\s?[\doOQlI|sSBzZ]{3})+|\d{3,9})(?:[.,][0oO]{2})?\s*[-,.]?\s*$/i;
const TOTAL = /\b(?:grand\s*total|total\s*(?:belanja|bayar|harga)?|jumlah(?:\s*rp)?|jml|ttl)\b/i, LEWAT = /\b(?:sub\s*-?total|tunai|cash|kembali(?:an)?|change|bayar|debit|kredit|qris|gopay|ovo|dana|shopeepay|ppn|pajak|tax|dpp|diskon|disc|hemat|potongan|member|point|poin|kasir|npwp|telp|tlp|hp|wa|jl|jalan|no\.?\s*(?:nota|struk|trx)|item|qty|terima\s*kasih|tanggal|tgl|jam|harga\s*jual)\b/i;
const uang = t => { const b = betul(t.replace(/[^\doOQlI|!sSBzZ.,\s]/g, '')).replace(/[.,]00$/, ''); const v = parseInt(b.replace(/\D/g, ''), 10); return Number.isFinite(v) ? v : 0; };

const mirip = (a, b) => { if (a === b || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const [x, y] = a.length >= b.length ? [a, b] : [b, a]; return x.length === y.length ? x.slice(i + 1) === y.slice(i + 1) : x.slice(i + 1) === y.slice(i); }; // beda satu angka
// lines: [{ t: teks, y: keyakinan 0-100 }]. Hasil: { toko, tgl, total, item: [{ n, j, e, ragu }] }
export function bacaNota(st, lines, kini) {
  const l = lines.map(x => ({ t: x.t.replace(/\s+/g, ' ').trim().replace(/(\d{3})(?: [^\d\s]{1,3})+$/, '$1'), y: x.y ?? 100 })).filter(x => x.t.length > 1), item = []; let total = 0, paksa = false, toko = '', d = kini, habis = false, gantung = '';
  for (const { t, y } of l) {
    const m = /\b([0-3]?\d)[\/.\-]([01]?\d)[\/.\-](20)?(\d\d)\b/.exec(t); if (m && d === kini) { const x = `20${m[4]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; if (+m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12 && x <= kini && x > String(+kini.slice(0, 4) - 1)) d = x; if (!HARGA.test(t.replace(m[0], ''))) continue; }
    const h = HARGA.exec(t), sub = /sub\s*-?\s*total/i.test(t);
    if (TOTAL.test(t) && !sub) { if (h && !/\bitem\b/i.test(t)) { const v = uang(h[1]); if (v >= 100 && !habis) { total = v; habis = true; } } continue; }
    if (sub || LEWAT.test(t)) { if (/tunai|cash|kembali/i.test(t)) habis = habis || item.length > 0; gantung = ''; continue; }
    if (!h) { if (!item.length && !toko && /[a-z]{3}/i.test(t) && y > 35 && !/^nota\b|^struk\b|kontan/i.test(t)) toko = t.replace(/[^\w\s.&'-]/g, '').trim().slice(0, 40); else if (/[a-z]{3}/i.test(t)) gantung = t; continue; }
    if (habis) continue;
    let n = t.slice(0, h.index), j = uang(h[1]);
    // "Indomie 2 x 3.500 7.000" atau baris kedua "2 x 3.500 = 7.000" yang namanya ada di baris atas
    n = n.replace(/\s*\d+(?:[.,]\d+)?\s*(?:pcs|bh|pc|kg)?\s*[xX@*×]\s*(?:rp\.?\s*)?[\d.,]+\s*=?\s*$/i, '').replace(/\s+\d{1,3}\s+[\d.,]{3,}\s*$/, '').replace(/^[\W_]+|[\s:.\-=]+$/g, '').replace(/\s+/g, ' ').trim();
    if (!/[a-z]{2}/i.test(n)) { if (!gantung) continue; n = gantung.replace(/^[\W_]+|[\s:.\-=]+$/g, ''); } gantung = '';
    n = n.replace(/^(?:(?!es\b)(?:[^\d\s]{1,2}|\d{1,2})\s+)+(?=[a-z]{3})/i, ''); // sisa tepi kertas yang terbaca sebagai huruf
    if (j < 100 || j > 1e9 || !/[a-z]{2}/i.test(n)) continue;
    n = n.slice(0, 48); n = n === n.toUpperCase() ? n[0] + n.slice(1).toLowerCase() : n[0].toUpperCase() + n.slice(1);
    item.push({ n, j, y, e: tebak(st, n), ragu: y < 62 || /[^\d.,\s]/.test(h[1]) || j % 50 !== 0 });
  }
  let s = item.reduce((a, x) => a + x.j, 0);
  if (total && s !== total) { // satu angka salah baca sedikit (74.000 terbaca 714.000): betulkan dari totalnya, tetap ditandai supaya dicek
    const c = item.map((x, i) => [i, total - s + x.j]).filter(([i, v]) => v >= 100 && mirip(String(v), String(item[i].j))); c.sort((a, b) => item[a[0]].y - item[b[0]].y); if (c.length) { const [i, v] = c[0]; // kalau ada beberapa kemungkinan, yang paling tidak yakin terbaca
      item[i] = { ...item[i], j: v, ragu: true }; s = total; paksa = true; }
  }
  if (!item.length && total) item.push({ n: toko ? 'Belanja ' + toko : 'Belanja', j: total, e: tebak(st, 'belanja ' + toko), ragu: true });
  return { toko, d, total, item: item.map(({ y, ...x }) => x), cocok: !total || s === total, paksa };
}
