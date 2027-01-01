// Hitungan uang. Semuanya fungsi biasa tanpa layar, supaya mudah dites (test/uang.test.mjs).
//
// Isi catatan (`st`) berupa lima kumpulan baris, bentuknya sama persis dengan yang disimpan online:
//   env     { id, n, w, o, arsip? }            amplop. w: nama warna, o: urutan
//   jatah   { id: '2027-01:pokok', b, e, j, x } jatah satu amplop di satu bulan. x: sisa yang dibawa dari bulan sebelumnya
//   tx      { id, d: '2027-01-12', n, j, e, c, at, oleh? }  uang keluar, atau uang masuk kalau e = '_masuk'. c: cara mencatat
//   tagihan { id, n, j, e, t, dari }            tagihan rutin, t: tanggal jatuh tempo
//   bulan   { id: '2027-01', ke: { pokok: 'simpan' | 'bawa' } }  bulan yang sudah ditutup
export const KIND = ['env', 'jatah', 'tx', 'tagihan', 'bulan'], MASUK = '_masuk';
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const WARNA = ['pokok', 'anak', 'pribadi', 'simpan', 'jingga', 'ungu', 'langit'];

/* ---------- Angka dan tanggal ---------- */
export const angka = n => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const rp = n => (n < 0 ? '-' : '') + 'Rp' + angka(n);
export const keAngka = t => Math.min(1e12, parseInt(String(t).replace(/\D/g, ''), 10) || 0); // isian "8.500.000"
const p2 = n => String(n).padStart(2, '0');
export const tgl = (t = new Date()) => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
const jadi = d => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) || 1);
export const bulanDari = d => d.slice(0, 7), hariKe = d => +d.slice(8, 10);
export const geser = (d, n) => { const t = jadi(d); t.setDate(t.getDate() + n); return tgl(t); };
export const bulanLain = (b, n) => { const t = new Date(+b.slice(0, 4), +b.slice(5, 7) - 1 + n, 1); return tgl(t).slice(0, 7); };
export const jumlahHari = b => new Date(+b.slice(0, 4), +b.slice(5, 7), 0).getDate();
export const namaBulan = (b, tahun) => BULAN[+b.slice(5, 7) - 1] + (tahun ? ' ' + b.slice(0, 4) : '');
export const namaTgl = d => `${hariKe(d)} ${namaBulan(d)}`;
export const namaHari = (d, kini) => (d === kini ? 'Hari ini' : d === geser(kini, -1) ? 'Kemarin' : `${HARI[jadi(d).getDay()]}, ${namaTgl(d)}`);
let urut = 0; export const idBaru = () => Date.now().toString(36) + (urut++ % 1296).toString(36).padStart(2, '0') + Math.random().toString(36).slice(2, 6);

/* ---------- Awal ---------- */
export const kosong = () => ({ env: {}, jatah: {}, tx: {}, tagihan: {}, bulan: {} });
export const awal = () => ({ ...kosong(), env: Object.fromEntries([['pokok', 'Pokok'], ['anak', 'Anak'], ['pribadi', 'Simpanan pribadi']].map(([id, n], o) => [id, { id, n, w: id, o }])) });
export const isiKosong = st => KIND.every(k => k === 'env' || !Object.keys(st[k]).length);
export const taruh = (st, kind, ...rows) => ({ ...st, [kind]: { ...st[kind], ...Object.fromEntries(rows.map(r => [r.id, r])) } });
export const buang = (st, kind, ...ids) => { const o = { ...st[kind] }; ids.forEach(i => delete o[i]); return { ...st, [kind]: o }; };

/* ---------- Bulan ---------- */
export const semuaEnv = st => Object.values(st.env).filter(e => !e.arsip).sort((a, b) => (a.o - b.o) || (a.id < b.id ? -1 : 1));
export const jatahId = (b, e) => b + ':' + e;
export const sudahMulai = (st, b) => Object.values(st.jatah).some(j => j.b === b);
export const bulanAda = st => [...new Set([...Object.values(st.jatah).map(j => j.b), ...Object.values(st.tx).map(t => bulanDari(t.d))])].sort();
export const bulanJatahSebelum = (st, b) => Object.values(st.jatah).reduce((a, j) => (j.b < b && (!a || j.b > a) ? j.b : a), null);
// Bulan yang belum dimulai meminjam jatah bulan sebelumnya, tanpa sisa bawaannya. Jadi mencatat tetap bisa kapan saja.
export function jatahDi(st, b, e) {
  const j = st.jatah[jatahId(b, e)]; if (j) return j.j + (j.x || 0); if (sudahMulai(st, b)) return 0;
  const s = bulanJatahSebelum(st, b), q = s && st.jatah[jatahId(s, e)]; return q ? q.j : 0;
}
const perBulan = new WeakMap(); // st.tx tidak pernah diubah di tempat, jadi hasilnya bisa diingat
export function txDi(st, b) {
  let m = perBulan.get(st.tx); if (!m) { m = new Map(); for (const t of Object.values(st.tx)) { const k = bulanDari(t.d), l = m.get(k); if (l) l.push(t); else m.set(k, [t]); } perBulan.set(st.tx, m); } return m.get(b) || [];
}
export const terbaru = (a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (b.at || 0) - (a.at || 0) || (a.id < b.id ? 1 : -1));
const tot = l => l.reduce((a, t) => a + t.j, 0);

// Ringkasan satu bulan: yang ditampilkan di beranda.
export function ringkas(st, b, kini) {
  const l = txDi(st, b), per = {}; for (const t of l) per[t.e] = (per[t.e] || 0) + t.j;
  const envs = semuaEnv(st).map(e => {
    const p = per[e.id] || 0, jatah = jatahDi(st, b, e.id), sisa = jatah - p;
    return { ...e, pakai: p, jatah, sisa, lewat: sisa < 0, isi: Math.max(0, Math.min(1, jatah ? sisa / jatah : 0)) };
  });
  const sisa = envs.reduce((a, e) => a + e.sisa, 0), jatah = envs.reduce((a, e) => a + e.jatah, 0), kb = bulanDari(kini), n = jumlahHari(b);
  const hari = b === kb ? n - hariKe(kini) + 1 : b > kb ? n : 0; // hari yang tersisa, termasuk hari ini
  return { b, envs, sisa, jatah, pakai: jatah - sisa, hari, sehari: hari ? Math.max(0, Math.floor(sisa / hari / 1000) * 1000) : 0, hariIni: tot(l.filter(t => t.d === kini && envs.some(e => e.id === t.e))), masuk: per[MASUK] || 0, mulai: sudahMulai(st, b), tutup: st.bulan[b] || null };
}
// Sisa uang belanja di tiap akhir hari, untuk grafik. sampai: tanggal terakhir yang sudah terjadi.
export function sisaHarian(st, b, kini) {
  const envs = semuaEnv(st), ids = new Set(envs.map(e => e.id)), kb = bulanDari(kini), sampai = b < kb ? jumlahHari(b) : b === kb ? hariKe(kini) : 0, tiap = Array(32).fill(0);
  for (const t of txDi(st, b)) if (ids.has(t.e)) tiap[hariKe(t.d)] += t.j;
  let s = envs.reduce((a, e) => a + jatahDi(st, b, e.id), 0); const awalnya = s; return { awal: awalnya, l: Array.from({ length: sampai }, (_, i) => (s -= tiap[i + 1])) };
}
export const terpakaiSampai = (st, b, h) => { const per = {}; for (const t of txDi(st, b)) if (hariKe(t.d) <= h) per[t.e] = (per[t.e] || 0) + t.j; return per; };

/* ---------- Mulai dan tutup bulan ---------- */
// Usulan isi bulan baru: amplop, jatah, dan uang masuk memakai bulan sebelumnya.
export function usulBulan(st, b) {
  const s = bulanJatahSebelum(st, b), envs = semuaEnv(st), r = s && ringkas(st, s, geser(b + '-01', -1)), gaji = s && st.tx['gaji:' + s];
  return { dari: s, masuk: gaji ? gaji.j : r ? r.masuk : 0, jatah: Object.fromEntries(envs.map(e => [e.id, (s && st.jatah[jatahId(s, e.id)] || { j: 0 }).j])), sisa: r && !st.bulan[s] && s === bulanLain(b, -1) ? Object.fromEntries(r.envs.filter(e => e.sisa > 0).map(e => [e.id, e.sisa])) : {} };
}
const sisaDi = (st, b) => { const per = {}; for (const t of txDi(st, b)) per[t.e] = (per[t.e] || 0) + t.j; return Object.fromEntries(semuaEnv(st).map(e => [e.id, Math.max(0, jatahDi(st, b, e.id) - (per[e.id] || 0))])); };
const tambahX = (st, b, e, x) => { const id = jatahId(b, e); return taruh(st, 'jatah', { ...(st.jatah[id] || { id, b, e, j: 0 }), x }); };
// Menutup bulan: sisa tiap amplop jadi tambahan di amplop yang sama bulan berikutnya.
export function tutupBulan(st, b, at = Date.now()) {
  const depan = bulanLain(b, 1), l = Object.entries(sisaDi(st, b)).filter(([, j]) => j > 0); let n = l.length ? pastiMulai(st, depan) : st; for (const [e, x] of l) n = tambahX(n, depan, e, x);
  return taruh(n, 'bulan', { id: b, ke: Object.fromEntries(l.map(([e]) => [e, 'bawa'])), at });
}
// Bulan yang sudah ditutup lalu catatannya dibetulkan: selisih sisanya ikut ke bulan berikutnya. a: sebelum diubah, s: sesudahnya.
export function teruskan(a, s) {
  if (a === s || (a.tx === s.tx && a.jatah === s.jatah)) return s;
  for (const b of Object.keys(s.bulan).sort()) {
    const depan = bulanLain(b, 1); if (!a.bulan[b] || !sudahMulai(s, depan)) continue; const A = sisaDi(a, b), B = sisaDi(s, b);
    for (const e of Object.keys(B)) {
      const d = B[e] - (A[e] || 0), id = jatahId(depan, e), x = (s.jatah[id] || {}).x || 0, x0 = (a.jatah[id] || {}).x || 0;
      if (!d || x !== x0 || (!x && A[e] > 0)) continue; // x berubah bersamaan, atau memang sudah dikosongkan pengguna: jangan disentuh
      s = tambahX(s, depan, e, Math.max(0, x + d));
    }
  }
  return s;
}
// Dulu sisa semua amplop dikumpulkan ke Simpanan pribadi. Sekarang dikembalikan ke amplopnya masing-masing, jumlah uangnya tetap.
export function kembalikanSisa(st) {
  let n = st;
  for (const t of Object.values(st.bulan)) {
    const l = Object.keys(t.ke || {}).filter(e => t.ke[e] === 'simpan' && e !== 'pribadi'); if (!l.length) continue; const depan = bulanLain(t.id, 1), S = sisaDi(n, t.id); let x = (n.jatah[jatahId(depan, 'pribadi')] || {}).x || 0;
    for (const e of l) { const j = Math.min(x, S[e] || 0); if (!j) continue; x -= j; n = tambahX(n, depan, e, ((n.jatah[jatahId(depan, e)] || {}).x || 0) + j); n = tambahX(n, depan, 'pribadi', x); }
    n = taruh(n, 'bulan', { ...t, ke: Object.fromEntries(Object.keys(t.ke).map(e => [e, 'bawa'])) });
  }
  return n;
}
export function bukaBulan(st, b) { // membatalkan tutupBulan
  const t = st.bulan[b]; if (!t) return st; const depan = bulanLain(b, 1); let n = st;
  for (const [e, k] of Object.entries(t.ke || {})) { const j = n.jatah[jatahId(depan, e)]; if (k === 'bawa' && j) n = taruh(n, 'jatah', { ...j, x: 0 }); } return buang(n, 'bulan', b);
}
// jatah: { envId: rupiah }. Sisa bawaan yang sudah ada tidak ikut berubah.
export function mulaiBulan(st, b, { masuk, jatah, at = Date.now() }) {
  let n = st; if (masuk > 0) n = taruh(n, 'tx', { ...(n.tx['gaji:' + b] || { at, d: b + '-01' }), id: 'gaji:' + b, n: 'Uang masuk', j: masuk, e: MASUK, c: 'gaji' }); else if (n.tx['gaji:' + b]) n = buang(n, 'tx', 'gaji:' + b);
  return taruh(n, 'jatah', ...semuaEnv(st).map(e => ({ id: jatahId(b, e.id), b, e: e.id, j: Math.round(jatah[e.id] || 0), x: (st.jatah[jatahId(b, e.id)] || {}).x || 0 })));
}
// Jatah bulan ini harus sudah berupa baris sendiri sebelum diubah satu-satu.
export const pastiMulai = (st, b) => { if (sudahMulai(st, b)) return st; const u = usulBulan(st, b); return mulaiBulan(st, b, { masuk: 0, jatah: u.jatah }); };
// Membetulkan isi satu amplop: j = jatah bulan itu, x = tambahan dari sisa bulan sebelumnya
export function ubahIsi(st, b, e, j, x = 0) { const s = pastiMulai(st, b), id = jatahId(b, e); return taruh(s, 'jatah', { ...(s.jatah[id] || { id, b, e }), j: Math.max(0, j), x: Math.max(0, x) }); }
export function pindahJatah(st, b, dari, ke, j) {
  const s = pastiMulai(st, b), a = s.jatah[jatahId(b, dari)] || { id: jatahId(b, dari), b, e: dari, j: 0, x: 0 }, z = s.jatah[jatahId(b, ke)] || { id: jatahId(b, ke), b, e: ke, j: 0, x: 0 };
  const x = Math.min(j, a.x || 0), i = j - x; // sisa bulan lalu diambil dulu, baru jatahnya
  return taruh(s, 'jatah', { ...a, j: a.j - i, x: (a.x || 0) - x }, { ...z, j: z.j + i, x: (z.x || 0) + x });
}
// Pembagian awal sebelum pengguna mengatur sendiri. Dibulatkan ke 50 ribu, selisihnya masuk amplop pertama.
export function bagiOtomatis(st, masuk) {
  const l = semuaEnv(st), W = { pokok: 50, anak: 20, pribadi: 30 }, w = l.map(e => W[e.id] || 10), s = w.reduce((a, b) => a + b, 0) || 1, o = {};
  l.forEach((e, i) => { o[e.id] = Math.floor((masuk * w[i]) / s / 50000) * 50000; }); if (l.length) o[l[0].id] += masuk - tot(Object.values(o).map(j => ({ j }))); return o;
}

// Persen tiap amplop, dibulatkan supaya jumlahnya selalu pas 100. Yang ada isinya tapi di bawah 1 persen ditulis <1%.
export function persen(l) {
  const s = l.reduce((a, b) => a + b, 0); if (!(s > 0)) return l.map(() => '0%');
  const p = l.map(x => (x / s) * 100), o = p.map(Math.floor), kurang = 100 - o.reduce((a, b) => a + b, 0);
  p.map((x, i) => [x - o[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, kurang).forEach(([, i]) => { o[i]++; });
  return o.map((x, i) => (x || !l[i] ? `${x}%` : '<1%'));
}

/* ---------- Tagihan rutin ---------- */
export const tagihanTx = (id, b) => `tgh:${id}:${b}`;
export const daftarTagihan = (st, b) => Object.values(st.tagihan).filter(t => !t.dari || t.dari <= b).map(t => ({ ...t, lunas: !!st.tx[tagihanTx(t.id, b)], d: `${b}-${p2(Math.min(t.t, jumlahHari(b)))}` })).sort((a, c) => (a.d < c.d ? -1 : a.d > c.d ? 1 : a.n < c.n ? -1 : 1));
export const bayar = (st, t, b, kini) => (st.tx[tagihanTx(t.id, b)] ? buang(st, 'tx', tagihanTx(t.id, b)) : taruh(st, 'tx', { id: tagihanTx(t.id, b), d: b === bulanDari(kini) ? kini : t.d, n: t.n, j: t.j, e: t.e, c: 'tagihan', at: Date.now() }));

/* ---------- Bentuk data ---------- */
// Yang boleh mencatat bisa mengirim data berbentuk apa saja lewat API, dan cadangan bisa saja sudah diubah tangan.
const str = (x, n = 80) => (typeof x === 'string' ? x.slice(0, n) : ''), num = x => (Number.isFinite(x) ? Math.round(Math.max(-1e12, Math.min(1e12, x))) : 0), hari = d => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d || ''), bln = b => /^\d{4}-(0[1-9]|1[0-2])$/.test(b || '');
export const RAPI = {
  env: (id, d) => ({ id, n: str(d.n, 24) || 'Amplop', w: WARNA.includes(d.w) ? d.w : 'jingga', o: num(d.o), ...(d.arsip ? { arsip: true } : {}) }),
  jatah: (id, d) => (bln(d.b) && str(d.e) && id === jatahId(d.b, d.e) ? { id, b: d.b, e: str(d.e), j: num(d.j), x: num(d.x) } : null),
  tx: (id, d) => (hari(d.d) && str(d.e) ? { id, d: d.d, n: str(d.n) || 'Tanpa nama', j: Math.max(0, num(d.j)), e: str(d.e), c: str(d.c, 12), at: num(d.at), ...(d.oleh ? { oleh: str(d.oleh, 60) } : {}) } : null),
  tagihan: (id, d) => (str(d.e) ? { id, n: str(d.n) || 'Tagihan', j: Math.max(0, num(d.j)), e: str(d.e), t: Math.max(1, Math.min(31, num(d.t) || 1)), dari: bln(d.dari) ? d.dari : null } : null),
  bulan: (id, d) => (bln(id) ? { id, ke: d.ke && typeof d.ke === 'object' ? d.ke : {}, at: num(d.at) } : null),
};
// Dulu Simpanan dan Pribadi dua amplop. Kalau Simpanan belum pernah dipakai mencatat, keduanya disatukan. Kalau sudah, ia jadi amplop biasa.
function satukan(s) {
  const l = s && s.env && Object.values(s.env).find(e => e && e.simpan === true), p = l && s.env.pribadi; if (!l || !p || p.arsip || Object.values(s.tx || {}).some(t => t && t.e === l.id)) return s;
  const env = { ...s.env, pribadi: { ...p, n: p.n === 'Pribadi' ? 'Simpanan pribadi' : p.n } }, jatah = { ...s.jatah }; delete env[l.id];
  for (const [id, j] of Object.entries(jatah)) if (j && j.e === l.id) { delete jatah[id]; const k = jatahId(j.b, 'pribadi'), a = jatah[k] || { id: k, b: j.b, e: 'pribadi', j: 0, x: 0 }; jatah[k] = { ...a, j: (a.j || 0) + (j.j || 0), x: (a.x || 0) + (j.x || 0) }; }
  return { ...s, env, jatah };
}
export const rapi = s0 => { const o = kosong(), s = satukan(s0); for (const k of KIND) for (const [id, d] of Object.entries((s && s[k]) || {})) { const r = d && typeof d === 'object' && RAPI[k](id, d); if (r) o[k][id] = r; } return o; };
export const bacaCadangan = t => { let o; try { o = JSON.parse(t); } catch { return null; } if (!o || o.app !== 'bulanan' || !o.data) return null; const s = rapi(o.data); return Object.keys(s.env).length ? s : null; };
