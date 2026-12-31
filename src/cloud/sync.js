// Menyamakan catatan di perangkat dengan yang online. Tidak ada jaringan di sini, semuanya lewat `api`.
//
// Cara kerjanya: setiap perubahan di perangkat masuk antrean (`out`), hanya kuncinya, isinya tetap di catatan. Antrean
// ikut disimpan, jadi mencatat tanpa internet tetap terkirim nanti. Baris dari server dipakai kecuali yang masih
// mengantre di sini. Kalau dua orang mengubah baris yang sama, yang terakhir terkirim yang dipakai.
import { KIND, RAPI } from '../data/uang.js';

// Waktu server dalam mikrodetik. Date.parse sendiri hanya sampai milidetik.
export const stamp = t => { const m = /^(.{10})[T ](\d\d:\d\d:\d\d)(?:\.(\d+))?(.*)$/.exec(t || ''); return m ? Date.parse(`${m[1]}T${m[2]}${/^[+-]\d\d$/.test(m[4]) ? m[4] + ':00' : m[4] || 'Z'}`) * 1000 + +((m[3] || '') + '000000').slice(0, 6) : 0; };
export const beda = (a, b) => { const l = []; for (const k of KIND) if (a[k] !== b[k]) { for (const id in b[k]) if (a[k][id] !== b[k][id]) l.push(k + '/' + id); for (const id in a[k]) if (!(id in b[k])) l.push(k + '/' + id); } return l; };
const pecah = key => { const i = key.indexOf('/'); return [key.slice(0, i), key.slice(i + 1)]; };
const isi = ({ id, ...d }) => d;
export const semuaKunci = st => KIND.flatMap(k => Object.keys(st[k]).map(id => k + '/' + id));

// get(): catatan sekarang. set(fn): pasang perubahan dari server. status: 'sinkron' | 'mengirim' | 'offline' | 'gagal'
export function createSync({ api, book, pemilik, get, set, storage, onStatus = () => {}, onEvent = () => {}, jeda = 900, ulang = 2000 }) {
  const KEY = 'bulanan:antre:' + book; let out = {}, srv = {}, sejak = null, hidup = true, siap = false, sibuk = false, lagi = false, perlu = true, coba = 0, status = '', timer, quit = [], tunggu = [];
  const kabar = (s, m) => { if (hidup && (s !== status || m)) { status = s; onStatus(s, m || ''); } };
  const tulis = () => { if (siap && storage) Promise.resolve(storage.setItem(KEY, JSON.stringify({ out: Object.keys(out), sejak }))).catch(() => {}); };

  function pakai(rows, penuh) { // terima baris dari server
    const baru = []; for (const r of rows) { const k = r.kind + '/' + r.id, t = stamp(r.updated_at); if (srv[k] >= t && !penuh) continue; srv[k] = t; if (!sejak || t > stamp(sejak)) sejak = r.updated_at; if (!(k in out)) baru.push(r); }
    const ada = penuh && new Set(rows.filter(r => !r.deleted).map(r => r.kind + '/' + r.id));
    set(st => {
      let n = st; const ganti = k => { if (n[k] === st[k]) n = { ...n, [k]: { ...n[k] } }; return n[k]; };
      for (const r of baru) {
        const o = !r.deleted && RAPI[r.kind] && r.data ? RAPI[r.kind](r.id, r.data) : null, q = KIND.includes(r.kind) && n[r.kind][r.id]; if (!KIND.includes(r.kind)) continue;
        if (!o) { if (q) delete ganti(r.kind)[r.id]; } else if (!q || JSON.stringify(q) !== JSON.stringify(o)) ganti(r.kind)[r.id] = o;
      }
      if (ada) for (const key of semuaKunci(st)) if (!ada.has(key) && !(key in out)) { const [k, id] = pecah(key); delete ganti(k)[id]; } // sudah tidak boleh dilihat, atau dihapus
      return n;
    });
  }
  async function kirim(keys) {
    const st = get(), asal = {}, rows = keys.map(key => { const [kind, id] = pecah(key), o = st[kind][id]; asal[key] = o; return o ? { kind, id, data: isi(o) } : { kind, id, deleted: true }; });
    let ack; try { ack = await api.kirim(book, rows); } catch (e) {
      if (e.kind !== 'izin' && e.kind !== 'data') throw e;
      if (keys.length > 1) { const m = keys.length >> 1; await kirim(keys.slice(0, m)); return kirim(keys.slice(m)); } // cari yang bermasalah, sisanya tetap jalan
      delete out[keys[0]]; delete srv[keys[0]]; sejak = null; perlu = true; kabar('gagal', e.message); return;
    }
    const t = Object.fromEntries(ack.map(r => [r.kind + '/' + r.id, stamp(r.updated_at)])), kini = get();
    for (const key of keys) { const [k, id] = pecah(key); if (t[key]) srv[key] = Math.max(srv[key] || 0, t[key]); if (kini[k][id] === asal[key]) delete out[key]; } // diubah lagi selama mengirim: tetap antre
    tulis();
  }
  async function jalan() {
    if (!hidup || !siap) return; if (sibuk) { lagi = true; return; } sibuk = true; clearTimeout(timer);
    try {
      do {
        lagi = false; if (Object.keys(out).length) kabar('mengirim');
        if (perlu) { perlu = false; const penuh = !pemilik || !sejak, r = await api.tarik(book, penuh ? null : sejak); if (!hidup) return; pakai(r, penuh); tulis(); }
        // Amplop dulu, lalu isinya, supaya HP lain tidak sempat menampilkan catatan tanpa amplop
        const q = Object.keys(out).sort((a, b) => KIND.indexOf(pecah(a)[0]) - KIND.indexOf(pecah(b)[0])); for (let i = 0; i < q.length && hidup; i += 200) await kirim(q.slice(i, i + 200)); if (!hidup) return;
        if (q.length && Object.keys(out).length) lagi = true;
      } while ((lagi || perlu) && hidup);
      coba = 0; if (status !== 'gagal' || !Object.keys(out).length) kabar('sinkron');
    } catch (e) {
      const off = e.kind === 'offline'; coba++; perlu = true; kabar(off ? 'offline' : 'gagal', off || coba > 1 ? '' : e.message);
      if (hidup && e.kind !== 'belum') timer = setTimeout(jalan, Math.min(off ? 6e4 : 3e5, ulang * 2 ** (coba - 1)) * (0.8 + 0.4 * Math.random()));
    } finally { sibuk = false; const t = tunggu; tunggu = []; t.forEach(f => f()); }
  }
  const sekarang = () => { perlu = true; return jalan(); };
  return {
    // semua: catatan yang baru pertama kali diunggah, jadi seluruh isinya masuk antrean
    async start(semua) {
      try { const s = JSON.parse(await storage.getItem(KEY)); if (s) { for (const k of s.out || []) out[k] = 1; sejak = s.sejak || null; } } catch {}
      if (semua) { for (const k of semuaKunci(get())) out[k] = 1; } if (!hidup) return; siap = true; tulis();
      quit.push(api.pantau(book, m => { if (!hidup) return; if (m.rows) { pakai(m.rows); tulis(); } else if (m.lagi) sekarang(); else onEvent(m); }));
      const g = globalThis; if (g.document && g.addEventListener) { const on = () => sekarang(), off = () => kabar('offline'), lihat = () => { if (!g.document.hidden) sekarang(); }; g.addEventListener('online', on); g.addEventListener('offline', off); g.document.addEventListener('visibilitychange', lihat); quit.push(() => { g.removeEventListener('online', on); g.removeEventListener('offline', off); g.document.removeEventListener('visibilitychange', lihat); }); }
      return jalan();
    },
    ubah(a, b) { const l = beda(a, b); if (!hidup || !l.length) return; for (const k of l) out[k] = 1; tulis(); if (status !== 'offline') kabar('mengirim'); clearTimeout(timer); timer = setTimeout(jalan, jeda); },
    sekarang, penuh: () => { sejak = null; return sekarang(); }, sisa: () => Object.keys(out).length,
    async tuntas() { if (sibuk) await new Promise(r => tunggu.push(r)); if (Object.keys(out).length) await jalan(); return !Object.keys(out).length; },
    stop(buang) { hidup = false; clearTimeout(timer); quit.forEach(f => f && f()); quit = []; if (buang && storage) Promise.resolve(storage.removeItem(KEY)).catch(() => {}); },
  };
}
