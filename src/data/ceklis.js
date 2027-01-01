// Ceklis bulanan: daftar yang harus dikerjakan tiap bulan. Centangnya kosong lagi setiap bulan baru.
// Disimpan sebagai "tagihan": { id, n, j, e, t, dari, g, s, k, o }
//   e  amplop yang ikut berkurang saat dicentang, atau CEKLIS kalau hanya dicentang
//   t  tanggal, 0 = kapan saja          g  kelompok, misalnya "Jago"     s  bagian di dalamnya, misalnya "Transfer"
//   k  keterangan                       o  urutan
import { buang, bulanDari, CEKLIS, idBaru, jumlahHari, tagihanTx, taruh } from './uang.js';

/* ---------- Membaca catatan yang ditempel ---------- */
const UANG = '(?:rp\\.?\\s*)?(\\d[\\d.,]*)\\s*(rb|ribu|k|jt|juta)?(?![\\w])';
const nilai = (a, s) => { if (s) { const v = parseFloat(/^\d{1,3}([.,]\d{3})+$/.test(a) ? a.replace(/[.,]/g, '') : a.replace(',', '.')); return Math.round(v * (/^(jt|juta)$/i.test(s) ? 1e6 : 1e3)); } return parseInt(a.replace(/[.,]\d{1,2}$/, '').replace(/\D/g, ''), 10) || 0; };
const uangSah = (a, s) => !!s || nilai(a, s) >= 1000;
const PANAH = /\s*(?:=>|->|→|⇒)\s*/, BULET = /^[•·●▪◦*‣–—-]\s+/, KOTAK = /^(?:[-*•]\s*)?(?:\[( |x|X|v|V|✓)?\]|[☐☑✅✔✓□■])\s*/;
const rapikan = n => { const t = n.replace(/^[\s=:,.–—-]+|[\s=:,–—-]+$/g, '').replace(/\s+/g, ' '); return t ? t[0].toUpperCase() + t.slice(1) : ''; };
// "(tanggal 1)" menjadi tanggal, isi kurung lainnya menjadi keterangan
function lepas(n) { let t = 0; const k = []; const s = n.replace(/\(([^()]*)\)/g, (_, x) => { const m = /^(?:tiap\s+)?(?:tgl|tanggal)\.?\s*(\d{1,2})$/i.exec(x.trim()); if (m && +m[1] >= 1 && +m[1] <= 31) t = +m[1]; else if (x.trim()) k.push(x.trim()); return ' '; }); return { n: rapikan(s).slice(0, 80), t, k: k.join(', ').slice(0, 160) }; }
const uangAkhir = s => { const m = new RegExp(UANG + '\\s*$', 'i').exec(s); return m && uangSah(m[1], m[2]) ? { j: nilai(m[1], m[2]), i: m.index } : null; };

// Hasil: { items: [{ g, s, n, j, k, t }], beda: [{ n, tulis, hitung }] }. beda: jumlah yang tertulis di judul tidak sama dengan isinya.
export function bacaCeklis(teks) {
  const mentah = String(teks || '').replace(/\u00a0/g, ' ').split(/\r?\n/).map(x => x.trim()), L = mentah.map((x, i) => ({ x, kosong: !i || !mentah[i - 1] })).filter(a => a.x), P = Array(L.length);
  for (let i = L.length - 1; i >= 0; i--) { // dari bawah, karena judul dikenali dari baris sesudahnya
    const { kosong } = L[i], sesudah = P[i + 1]; let x = L[i].x; const kotak = KOTAK.test(x); if (kotak) x = x.replace(KOTAK, ''); const bulet = !kotak && BULET.test(x); if (bulet) x = x.replace(BULET, '');
    const awal = new RegExp('^' + UANG + '\\s*(.+)$', 'i').exec(x), panah = PANAH.exec(x), titik = /:\s*$/.test(x);
    if (awal && uangSah(awal[1], awal[2]) && /[a-z]/i.test(awal[3])) { P[i] = { tipe: 'item', bulet, j: nilai(awal[1], awal[2]), ...lepas(awal[3]) }; continue; }
    const u = uangAkhir(x), item = (n, j) => ({ tipe: 'item', bulet, j, ...lepas(n) }), nama = panah ? x.slice(0, panah.index) : u ? x.slice(0, u.i) : x, isiSesudah = sesudah && sesudah.tipe === 'item' && !(bulet && sesudah.bulet);
    if (!kotak && (panah || titik)) { if (isiSesudah || (sesudah && sesudah.tipe === 'bagian')) P[i] = { tipe: bulet ? 'bagian' : 'kelompok', n: lepas(nama).n, tulis: u ? u.j : 0 }; else P[i] = u ? item(nama, u.j) : { tipe: 'judul' }; continue; }
    if (bulet && isiSesudah) { P[i] = { tipe: 'bagian', n: lepas(nama).n, tulis: u ? u.j : 0 }; continue; }
    if (u && rapikan(nama)) { P[i] = item(nama, u.j); continue; }
    if (!kotak && !bulet && kosong && sesudah && (sesudah.tipe === 'bagian' || (sesudah.tipe === 'item' && sesudah.j > 0))) { P[i] = { tipe: 'kelompok', n: lepas(x).n, tulis: 0 }; continue; }
    P[i] = !kotak && !bulet && (!i || (sesudah && sesudah.tipe === 'kelompok')) && L.length > 1 ? { tipe: 'judul' } : item(x, 0);
  }
  const items = [], beda = []; let g = '', s = '', T = {}; const jml = l => l.reduce((a, x) => a + x.j, 0);
  for (const p of P) { if (p.tipe === 'kelompok') { g = p.n.slice(0, 40); s = ''; if (p.tulis) T[g + '\n'] = p.tulis; } else if (p.tipe === 'bagian') { s = p.n.slice(0, 40); if (p.tulis) T[g + '\n' + s] = p.tulis; } else if (p.tipe === 'item' && p.n) items.push({ g, s, n: p.n, j: p.j, k: p.k, t: p.t }); }
  const tuju = tujuan(items); for (const [k, tulis] of Object.entries(T)) { const [a, b] = k.split('\n'), hitung = jml(items.filter(x => x.g === a && (!b || x.s === b) && !tuju.has(x))); if (hitung !== tulis) beda.push({ n: b || a, tulis, hitung }); }
  return { items, beda };
}

/* ---------- Susunan ---------- */
// "TF ke Jago" adalah uang pindah ke kelompok Jago, bukan uang keluar: tidak ikut dijumlahkan. Hasil: Map baris -> nama kelompok tujuannya.
export function tujuan(items) {
  const g = new Map(items.filter(x => x.g).map(x => [x.g.toLowerCase(), x.g])), o = new Map();
  for (const x of items) { const m = /^(?:tf|transfer|kirim|pindah|pindahkan|topup|top up|isi)\s+(?:ke|saldo)\s+(.+)$/i.exec(x.n), t = m && g.get(m[1].trim().toLowerCase()); if (t && t !== x.g) o.set(x, t); } return o;
}
export const daftarCeklis = (st, b) => Object.values(st.tagihan).filter(t => !t.dari || t.dari <= b).map(t => ({ ...t, lunas: !!st.tx[tagihanTx(t.id, b)] })).sort((a, c) => a.o - c.o || (a.t || 32) - (c.t || 32) || (a.n < c.n ? -1 : 1));
// Dikelompokkan: [{ g, j, masuk, bagian: [{ s, j, l }] }]. masuk: uang yang dikirim ke kelompok ini dari kelompok lain.
export function kelompokkan(items) {
  const T = tujuan(items), G = new Map(); for (const x of items) { let k = G.get(x.g || ''); if (!k) G.set(x.g || '', (k = { g: x.g || '', j: 0, masuk: 0, n: 0, lunas: 0, B: new Map() })); let p = k.B.get(x.s || ''); if (!p) k.B.set(x.s || '', (p = { s: x.s || '', j: 0, l: [] })); p.l.push(x); k.n++; if (x.lunas) k.lunas++; if (!T.has(x)) { k.j += x.j; p.j += x.j; } }
  for (const [x, t] of T) { const k = G.get(t); if (k) k.masuk += x.j; } return [...G.values()].map(({ B, ...k }) => ({ ...k, bagian: [...B.values()] }));
}
export const belumJumlah = items => { const T = tujuan(items); return items.reduce((a, x) => a + (x.lunas || T.has(x) ? 0 : x.j), 0); };

/* ---------- Mengubah ---------- */
export const centang = (st, t, b, kini) => { const id = tagihanTx(t.id, b); return st.tx[id] ? buang(st, 'tx', id) : taruh(st, 'tx', { id, d: b === bulanDari(kini) ? kini : `${b}-${String(Math.min(t.t || 31, jumlahHari(b))).padStart(2, '0')}`, n: t.n, j: t.j, e: t.e, c: 'tagihan', at: Date.now() }); };
const urutAkhir = st => Object.values(st.tagihan).reduce((a, t) => Math.max(a, t.o || 0), 0);
export function tambahCeklis(st, items, b, ganti) {
  const s = ganti ? { ...st, tagihan: {} } : st, o = urutAkhir(s); return taruh(s, 'tagihan', ...items.map((x, i) => ({ id: idBaru() + i, n: x.n, j: x.j, e: CEKLIS, t: x.t || 0, dari: b, g: x.g, s: x.s, k: x.k, o: o + i + 1 })));
}
export function simpanCeklis(st, x, b) { // x tanpa id: baru, diletakkan di akhir kelompoknya
  const lama = x.id && st.tagihan[x.id], id = x.id || idBaru(); let s = taruh(st, 'tagihan', { dari: b, o: urutAkhir(st) + 1, k: '', ...(lama || {}), ...x, id }); const q = s.tx[tagihanTx(id, b)];
  if (q && lama && (lama.e === CEKLIS || x.e === CEKLIS)) s = taruh(s, 'tx', { ...q, n: x.n, j: x.j, e: x.e }); return s; // sudah dicentang bulan ini: pengeluarannya ikut muncul atau hilang
}
