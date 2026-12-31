// Membaca catatan bebas: "susu 45rb, kemarin bensin 30 ribu, gaji 5jt" menjadi daftar catatan.
import { geser, idBaru, MASUK, semuaEnv, terbaru } from './uang.js';

/* ---------- Angka dalam kata: "enam puluh delapan ribu" -> 68000 ---------- */
const SAT = { nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11, seratus: 100, seribu: 1000, sejuta: 1e6, setengah: 0.5 }, KALI = { belas: 'b', puluh: 10, ratus: 100, ribu: 1e3, rb: 1e3, juta: 1e6, jt: 1e6, miliar: 1e9 };
const KATA = new RegExp(`\\b(?:${[...Object.keys(SAT), ...Object.keys(KALI)].join('|')})\\b(?:\\s+(?:${[...Object.keys(SAT), ...Object.keys(KALI)].join('|')})\\b)*`, 'gi');
export function nilaiKata(t) {
  let total = 0, grup = 0, akhir = 0;
  for (const w of t.toLowerCase().trim().split(/\s+/)) {
    if (w === 'seratus') { grup += 100; akhir = 0; } else if (w === 'seribu') { total += 1e3; } else if (w === 'sejuta') { total += 1e6; } else if (w in SAT) { akhir = SAT[w]; grup += akhir; }
    else if (w === 'belas') { grup += 10; akhir = 0; } else if (w === 'puluh' || w === 'ratus') { grup += akhir * (KALI[w] - 1); akhir = 0; } else if (w in KALI) { total += (grup || 1) * KALI[w]; grup = 0; akhir = 0; } else return null;
  }
  return total + grup;
}
// Hanya deretan yang besarnya masuk akal sebagai uang yang diubah, jadi "dua kopi" tetap "dua kopi".
const kataKeAngka = t => t.replace(KATA, (m, i) => { if (/\d\s*$/.test(t.slice(0, i))) return m; const v = nilaiKata(m); return v >= 1000 ? String(v) : m; });

/* ---------- Tebakan amplop ---------- */
const KAMUS = {
  anak: 'susu popok pampers diaper mainan sekolah spp les anak bayi bubur mpasi imunisasi posyandu paud tk daycare botol dot seragam buku mewarnai jajan-anak minyak-telon bedak-bayi',
  pokok: 'beras telur sayur sayuran listrik token air pdam galon gas elpiji minyak sabun pasar tahu tempe ayam daging ikan internet wifi pulsa kuota gula garam bumbu cabai bawang deterjen kontrakan kos sewa cicilan kpr iuran sampah obat dokter bpjs indomaret alfamart minimarket supermarket belanja tisu shampo sampo odol buah mie indomie sarimi supermi kecap saus tepung santan roti keju mentega margarin teh sirup sarden nugget sosis bakso aqua mineral pewangi pembersih pel sapu lampu baterai pokok',
  pribadi: 'bensin pertalite pertamax kopi makan parkir tol ojek gojek grab nonton bioskop rokok cukur potong rambut baju sepatu jajan game pulsa-game skincare gym buku hadiah kado arisan servis pribadi simpanan nabung tabungan emas investasi',
};
const PETA = {}; for (const [e, t] of Object.entries(KAMUS)) for (const w of t.split(' ')) if (!(w in PETA)) PETA[w.replace(/-/g, ' ')] = e;
const kata = n => n.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(w => w.length > 1), UMUM = new Set(['kg', 'pak', 'kotak', 'botol', 'buah', 'liter', 'di', 'ke', 'untuk', 'buat', 'beli', 'bayar', 'dan', 'yang', 'isi', 'ulang']);
const urutan = new WeakMap(), terakhir = st => { let l = urutan.get(st.tx); if (!l) urutan.set(st.tx, (l = Object.values(st.tx).sort(terbaru).slice(0, 600))); return l; }; // diurutkan sekali saja, bukan tiap huruf
// Urutannya: nama amplop disebut, pernah dicatat dengan nama yang mirip, kamus, lalu amplop yang tersisa.
export function tebak(st, nama) {
  const envs = semuaEnv(st), w = kata(nama), low = w.join(' '); if (!envs.length) return null;
  const sebut = envs.find(e => (w.includes(e.n.toLowerCase()) || (e.n.includes(' ') && low.includes(e.n.toLowerCase()))) && (w.length > 1 || !(PETA[w[0]] && st.env[PETA[w[0]]]))); if (sebut) return sebut.id;
  const inti = w.filter(x => !UMUM.has(x)); let sama = null, mirip = null, nilai = 0;
  for (const t of terakhir(st)) {
    if (t.e === MASUK || t.c === 'tutup' || !st.env[t.e] || st.env[t.e].arsip) continue; const k = kata(t.n); if (k.join(' ') === low && low) { sama = t.e; break; }
    const n = inti.filter(x => k.includes(x)).length / (inti.length || 1); if (n > nilai && n >= 0.5) { nilai = n; mirip = t.e; }
  }
  if (sama) return sama; if (mirip && nilai === 1) return mirip;
  const ada = e => st.env[e] && !st.env[e].arsip, k = Object.keys(PETA).filter(x => x.includes(' ') && low.includes(x)).concat(w).map(x => PETA[x]).find(e => e && ada(e));
  return k || mirip || (ada('pribadi') ? 'pribadi' : envs[0].id);
}

/* ---------- Membaca tulisan ---------- */
const UANG = /(?:rp\.?\s*)?(\d+(?:[.,]\d+)*)\s*(rebu|ribu|rb|k|juta|jt|perak)?(?![a-z\d])/gi, MASUKAN = /^(?:gaji|gajian|bonus|thr|dapat|dapet|terima|pemasukan|uang masuk|honor|upah|komisi|refund|cashback)\b/i;
const nilai = m => {
  const u = (m[2] || '').toLowerCase(), k = /^[rk]/.test(u) ? 1e3 : /^j/.test(u) ? 1e6 : 1; let v;
  if (k > 1) { const t = m[1], p = t.split(/[.,]/); v = p.length > 1 && p[p.length - 1].length < 3 ? parseFloat(p.slice(0, -1).join('') + '.' + p[p.length - 1]) : parseInt(p.join(''), 10); } else v = parseInt(m[1].replace(/[.,]00$/, '').replace(/[.,]/g, ''), 10);
  return Math.round(v * k);
};
export function baca(st, teks, kini) {
  const t = kataKeAngka(teks.replace(/\u00a0/g, ' ')).replace(/(\d),(\d)/g, '$1.$2').replace(/(\d+) hari (?:yang )?lalu\b/gi, '$1 hari silam'); // "lalu" juga dipakai sebagai pemisah
  const potong = t.split(/[,;\n]+|\s+(?:dan|terus|lalu|trus|sama|\+)\s+(?=\D*\d)/i), out = [];
  for (const p0 of potong) {
    let p = ' ' + p0 + ' ', d = kini;
    p = p.replace(/\s(kemarin lusa|kemaren lusa)\s/i, () => ((d = geser(kini, -2)), ' ')).replace(/\s(kemarin|kemaren|semalam)\s/i, () => ((d = geser(kini, -1)), ' ')).replace(/\s(\d+) hari silam\s/i, (_, n) => ((d = geser(kini, -Math.min(60, +n))), ' '));
    p = p.replace(/\s(?:tgl|tanggal)\s*(\d{1,2})\s/i, (_, n) => { const x = `${kini.slice(0, 8)}${String(n).padStart(2, '0')}`; if (+n < 1 || +n > 31 || Number.isNaN(+new Date(x))) return ' '; d = x; return ' '; });
    const l = [...p.matchAll(UANG)]; if (!l.length) continue;
    // Yang bersatuan uang diutamakan ("susu 6 kotak 45rb"), lalu angka terakhir yang paling besar kemungkinannya harga
    const m = l.filter(x => x[2] || /^rp/i.test(x[0])).pop() || l.filter(x => nilai(x) >= 1000).pop() || l[l.length - 1]; let j = nilai(m); if (!m[2] && j < 1000 && !/^rp/i.test(m[0])) j *= 1000; // "kopi 18"
    const n = (p.slice(0, m.index) + ' ' + p.slice(m.index + m[0].length)).replace(/\s(tadi|barusan|hari ini|aku|saya|beli|habis|seharga|harganya|abis)(?=\s)/gi, ' ').replace(/^\s*(?:untuk|buat|bayar|terus|lalu)\s/i, ' ').replace(/\s+/g, ' ').replace(/^[\s\-:.]+|[\s\-:.@=]+$/g, '').slice(0, 60);
    if (!j || j > 1e11) continue; const masuk = MASUKAN.test(n.trim()), nm = n || (masuk ? 'Uang masuk' : 'Pengeluaran');
    out.push({ n: nm[0].toUpperCase() + nm.slice(1), j, d, e: masuk ? MASUK : tebak(st, nm), k: nm.toLowerCase() });
  }
  return out;
}
export const jadiTx = (l, c, oleh) => l.map((x, i) => ({ id: idBaru(), d: x.d, n: x.n, j: x.j, e: x.e, c, at: Date.now() + i, ...(oleh ? { oleh } : {}) }));
