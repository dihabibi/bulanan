// Penghubung aplikasi dengan catatan online: akun, sinkron, dan permintaan izin.
//   N.sesi    undefined = belum tahu, null = belum masuk, { id, nama, email }
//   N.buku    semua catatan yang boleh dibuka: punya sendiri dan yang dibagikan orang lain
//   N.status  'sinkron' | 'mengirim' | 'offline' | 'gagal' | ''
//   N.minta   permintaan izin yang belum dijawab, N.orang yang sudah punya akses, N.sembunyi amplop yang hanya untuk pemilik
//   N.galat   sudah masuk tapi catatan online-nya belum bisa dibuka: { t, kode }, dicoba lagi sendiri
//   N.pulang  baru kembali dari Google: nama halaman tempat tombol login tadi ditekan
//   N.tanya   perangkat ini sudah berisi catatan, padahal akunnya juga: pengguna harus memilih
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CEKLIS, isiKosong, KIND, kosong, MASUK, semuaEnv, semuaTx } from '../data/uang.js';
import { ambil, atur, buangIsi, buka, dariServer, gantiBuku, isiSini, padaUbah, ubah } from '../store';
import { buatApi, buatClient } from './core';
import { createSync } from './sync';

const web = Platform.OS === 'web' && typeof window !== 'undefined';
let N = { sesi: undefined, buku: null, status: '', minta: [], orang: [], sembunyi: [], tanya: null, sibuk: false, memuat: false, galat: null, pulang: null }, mesin = null, lepas = null, bilang = () => {}, kenal = new Set(); const dengar = new Set();
const pasang = o => { N = { ...N, ...o }; dengar.forEach(f => f()); };
const telinga = f => (dengar.add(f), () => dengar.delete(f));
export const useNet = pilih => { const isi = () => (pilih ? pilih(N) : N); return useSyncExternalStore(telinga, isi, isi); }; // pilih: ambil satu nilai saja, supaya tidak digambar ulang untuk hal lain

export const api = buatApi(buatClient()); // dibuat saat berkas ini dimuat, jadi ?ajakan= sudah terpasang lagi sebelum dibaca di bawah
const param = k => (web ? new URLSearchParams(window.location.search).get(k) : null);
export const AJAKAN = param('ajakan'), IZIN = /^[0-9a-f-]{36}$/i.test(param('izin') || '') ? param('izin') : null;
export const buangParam = k => { if (!web) return; const u = new URL(window.location.href); u.searchParams.delete(k); window.history.replaceState(window.history.state, '', u.toString()); };
let tamu = !!AJAKAN; // sedang membuka link orang lain: jangan dulu membuatkan catatan sendiri

/* ---------- Mesin sinkron ---------- */
function berhenti(buang) { if (mesin) mesin.stop(buang); if (lepas) lepas(); mesin = lepas = null; pasang({ status: '', minta: [], orang: [], memuat: false }); }
async function nyalakan(semua) {
  berhenti(); const b = ambil().buku; if (!b) return; const pemilik = b.peran === 'owner', m = createSync({
    api, book: b.id, pemilik, storage: AsyncStorage, get: () => ambil().st, set: dariServer,
    onStatus: (status, t) => { pasang({ status, ...(status === 'sinkron' || status === 'gagal' ? { memuat: false } : {}) }); if (t) bilang({ t }); }, onEvent: e => { if (e.minta) izin(); else cek(); },
  });
  mesin = m; lepas = padaUbah((a, z) => m.ubah(a, z)); pasang({ memuat: !semua && !Object.keys(ambil().st.env).length }); if (pemilik) izin(); await m.start(semua);
}
// Bisa berubah selagi kita tidak melihat: izin dicabut, peran diganti, amplop ditutup.
async function cek(lempar) {
  let l; try { l = await api.buku(); } catch (e) { if (lempar) throw e; return null; } pasang({ buku: l }); const b = ambil().buku; if (!b || !N.sesi || b.uid !== N.sesi.id) return l; const n = l.find(x => x.id === b.id);
  if (!n) { berhenti(true); await buka(null); await buangIsi(b); bilang({ t: b.peran === 'owner' ? 'Catatan online ini sudah dihapus.' : `Kamu tidak punya akses lagi ke catatan ${b.nama}.` }); if (l.some(x => x.peran === 'owner')) await punyaku(); return l; }
  if (JSON.stringify(n) !== JSON.stringify(b)) { gantiBuku(n); if (mesin && n.peran !== 'owner') mesin.penuh(); } if (n.peran === 'owner') izin(); return l;
}
const SUDAH = '_ceklis1'; // tanda bahwa ceklis sudah pernah ditutup dari orang lain. Catatan yang dibuat sebelum ada ceklis ditutup sekali, selanjutnya terserah pemilik.
async function izin() {
  const b = ambil().buku; if (!b || b.peran !== 'owner' || !N.sesi) return;
  try {
    const [minta, orang, sembunyi] = await Promise.all([api.permintaan(b.id), api.orang(b.id), api.sembunyi(b.id)]); if (ambil().buku?.id !== b.id) return;
    const baru = minta.filter(r => !kenal.has(r.id)); minta.forEach(r => kenal.add(r.id)); pasang({ minta, orang, sembunyi }); if (!sembunyi.includes(SUDAH)) net.aturSembunyi([...new Set([...sembunyi, CEKLIS, SUDAH])]); if (baru.length) bilang({ t: baru.length > 1 ? `${baru.length} orang minta akses ke catatanmu` : `${baru[0].name} minta akses ke catatanmu`, lihat: 'bagikan' });
  } catch { /* dicek lagi nanti */ }
}

/* ---------- Setelah masuk ---------- */
async function punyaku() { // buka catatan sendiri, atau buatkan kalau belum ada
  const u = N.sesi; if (!u) return false; let l = await cek(true); const S = ambil(), punya = l.find(x => x.peran === 'owner');
  if (punya) { if (!S.buku && !isiKosong(S.st)) { pasang({ tanya: { n: semuaTx(S.st).length + Object.keys(S.st.tagihan).length } }); return false; } await buka(punya); await nyalakan(); return true; }
  const st = S.buku ? await isiSini() : S.st, id = await api.buat(u.nama.split(' ').slice(0, 3).join(' ')); // semua amplop pribadi tertutup sejak awal, pemilik yang membukanya
  await api.aturSembunyi(id, [MASUK, CEKLIS, SUDAH, ...semuaEnv(st).filter(e => e.id === 'pribadi').map(e => e.id)]); l = await api.buku(); pasang({ buku: l }); await buka(l.find(x => x.id === id), st); buangIsi(null); await nyalakan(true); return true;
}
// Menyiapkan catatan online sampai berhasil. Dulu kegagalannya diam saja, jadi pengguna yang sudah masuk disuruh masuk lagi.
let kerja = null, ulang, kali = 0;
function siapkan() { return (kerja = kerja || (async () => {
  clearTimeout(ulang); if (!N.sesi || tamu || N.tanya || ambil().buku) return !!ambil().buku; pasang({ galat: null });
  try { await punyaku(); kali = 0; return !!ambil().buku; } catch (e) {
    if (e.kind === 'login') { pasang({ sesi: null, galat: null }); return false; } // sesinya memang sudah habis, jadi tombol masuk harus muncul lagi
    pasang({ galat: { t: e.message, kode: e.kode } }); ulang = setTimeout(siapkan, Math.min(60000, 4000 * 2 ** kali++)); return false;
  }
})().finally(() => { kerja = null; })); }
async function masuk(u) {
  const dulu = N.sesi; pasang({ sesi: u }); const S = ambil(); if (!u) { clearTimeout(ulang); if (dulu) { berhenti(); pasang({ buku: null, galat: null }); } return; }
  if (S.buku && S.buku.uid !== u.id) { berhenti(); await buka(null); } if (dulu && dulu.id === u.id) return; atur({ masuk: true });
  if (ambil().buku) { nyalakan(); await cek(); } else if (tamu) await cek(); else { await siapkan(); if (N.galat) bilang({ t: N.galat.t }); }
}
export const net = {
  async mulai(f) {
    bilang = f; let ke = null; if (web) try { const p = JSON.parse(localStorage.getItem('bulanan:pulang')); localStorage.removeItem('bulanan:pulang'); if (p && Date.now() - p.at < 9e5) ke = p.ke; } catch {}
    let u = null, salah = false; try { u = await api.sesi(); } catch (e) { salah = true; bilang({ t: e.message }); } if (ke && !u && !salah) bilang({ t: 'Login belum selesai. Coba tekan Masuk dengan Google sekali lagi.' });
    if (ambil().buku && !u) nyalakan(); // tetap mengantre walau sesi habis
    if (ke && u) pasang({ pulang: ke }); await masuk(u); api.padaSesi(x => (x || N.sesi) && masuk(x)); AppState.addEventListener('change', a => { if (a === 'active' && N.sesi) { if (!ambil().buku) siapkan(); else cek(); if (!web && mesin) mesin.sekarang(); } });
  },
  async google(ke) { try { localStorage.setItem('bulanan:pulang', JSON.stringify({ ke: typeof ke === 'string' ? ke : 'beranda', at: Date.now() })); } catch {} pasang({ sibuk: true }); try { await api.masuk(); } catch (e) { bilang({ t: e.message }); pasang({ sibuk: false }); } },
  selesaiTamu() { tamu = false; }, siapkan, sudahPulang() { pasang({ pulang: null }); }, punyaku: () => punyaku().catch(e => (bilang({ t: e.message }), false)), cek: () => cek(), izin,
  // gabung: catatan di perangkat ini ikut masuk ke akun. Kalau keduanya punya jatah untuk bulan yang sama, yang online yang dipakai.
  async jawabTanya(gabung) {
    const sini = ambil().st, punya = N.buku.find(x => x.peran === 'owner'); pasang({ tanya: null }); await buka(punya); await nyalakan(); if (gabung) ubah(s => Object.fromEntries(KIND.map(k => [k, { ...sini[k], ...s[k] }]))); buangIsi(null);
  },
  async bukaBuku(b) { if (ambil().buku?.id === b.id) return; berhenti(); await buka(b); await nyalakan(); },
  // Hasilnya false kalau masih ada yang belum terkirim. paksa: tetap keluar.
  async keluar(paksa) {
    if (mesin && !paksa) { const ok = await Promise.race([mesin.tuntas(), new Promise(r => setTimeout(() => r(false), 5000))]); if (!ok) return false; }
    const l = [...(N.buku || []), ...(ambil().buku ? [ambil().buku] : [])]; berhenti(true); clearTimeout(ulang); pasang({ sesi: null, buku: null, tanya: null, galat: null }); await buka(null); // menyimpan dulu yang terbuka, jadi baru dibuang sesudahnya
    for (const b of l) { await buangIsi(b); AsyncStorage.removeItem('bulanan:antre:' + b.id).catch(() => {}); } await api.keluar(); return true;
  },
  async hapusAkun() { const b = (N.buku || []).find(x => x.peran === 'owner'); if (b) await api.hapus(b.id); return net.keluar(true); },
  async jawab(r, terima, peran) { await api.jawab(r.id, terima, peran); await izin(); },
  async aturSembunyi(env) { const b = ambil().buku, dulu = N.sembunyi; pasang({ sembunyi: env }); try { await api.aturSembunyi(b.id, env); } catch (e) { pasang({ sembunyi: dulu }); bilang({ t: e.message }); } },
  // Amplop baru tertutup dulu untuk orang lain, sampai pemilik membukanya sendiri.
  amplopBaru(id) { const b = ambil().buku; if (b && b.peran === 'owner' && N.sesi) net.aturSembunyi([...new Set([...N.sembunyi, id])]); },
};
export const kosongkan = () => ubah(() => ({ ...kosong(), env: ambil().st.env }));
