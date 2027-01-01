// Tempat semua isi aplikasi. Disimpan di perangkat dulu, lalu (kalau sudah login) disamakan dengan yang online.
//   S.st    catatan yang sedang dibuka (lihat src/data/uang.js)
//   S.buku  catatan online yang sedang dibuka: { id, nama, peran, uid }, atau null kalau hanya di perangkat ini
//   S.set   pengaturan perangkat ini saja: warna, kunci, gerakan
import { createContext, createElement, useContext, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { awal, kosong, rapi, teruskan } from './data/uang.js';

const K = 'bulanan:', slot = b => K + 'isi:' + (b ? b.id : 'sini'), SET = { warna: 'laut', gelap: false, gerak: 'normal', kunci: null, masuk: false };
let S = { siap: false, st: awal(), buku: null, set: SET, rusak: false }, timer; const dengar = new Set(), lokal = new Set();
const pasang = o => { S = { ...S, ...o }; dengar.forEach(f => f()); };
const baca = async k => { try { return JSON.parse(await AsyncStorage.getItem(k)); } catch { return null; } };
const tulis = (k, v) => AsyncStorage.setItem(k, JSON.stringify(v)).then(() => S.rusak && pasang({ rusak: false }), () => !S.rusak && pasang({ rusak: true }));

const pasangTelinga = f => (dengar.add(f), () => dengar.delete(f)), kini = () => S;
// Halaman yang sedang tidak terlihat tidak ikut digambar ulang setiap ada perubahan. Begitu dibuka lagi, isinya langsung yang terbaru.
const GerbangCtx = createContext(null);
export const useStore = () => { const g = useContext(GerbangCtx); return useSyncExternalStore(g ? g.pasang : pasangTelinga, g ? g.isi : kini, g ? g.isi : kini); };
export function Gerbang({ on, children }) {
  const r = useRef(null); if (!r.current) { const l = new Set(); let v = S, o = on; r.current = { pasang: f => (l.add(f), () => l.delete(f)), isi: () => (o ? S : v), kabar: () => { if (o) l.forEach(f => f()); }, atur: n => { if (n === o) return; v = S; const beda = n; o = n; if (beda) l.forEach(f => f()); } }; }
  useEffect(() => { const g = r.current; dengar.add(g.kabar); g.kabar(); return () => dengar.delete(g.kabar); }, []); useLayoutEffect(() => r.current.atur(on), [on]);
  return createElement(GerbangCtx.Provider, { value: r.current }, children);
}
// Nilai kecil yang sering berubah (tulisan yang sedang diketik, pesan singkat). Yang digambar ulang hanya yang memakainya, bukan seluruh aplikasi.
const sumber = v => { const l = new Set(), s = { isi: () => v, atur: n => { v = n; l.forEach(f => f()); }, pasang: f => (l.add(f), () => l.delete(f)) }; return s; };
export const useSumber = s => useSyncExternalStore(s.pasang, s.isi, s.isi);
export const DRAF = sumber({ t: '', c: 'tulis' }), PESAN = sumber(null);
export const ambil = () => S;
export const simpanSekarang = () => { clearTimeout(timer); timer = 0; return tulis(slot(S.buku), S.st); };
const nanti = () => { clearTimeout(timer); timer = setTimeout(simpanSekarang, 120); };
export async function muat() {
  const [set, buku] = await Promise.all([baca(K + 'set'), baca(K + 'buku')]), st = await baca(slot(buku));
  pasang({ siap: true, set: { ...SET, ...(set || {}) }, buku: buku || null, st: st ? rapi(st) : awal() });
}
// Perubahan dari pengguna: ikut masuk antrean kirim. Hasilnya catatan sebelum diubah, untuk tombol Batalkan.
export function ubah(fn) { const a = S.st, c = fn(a), b = S.buku && S.buku.peran !== 'owner' ? c : teruskan(a, c); if (b === a) return a; pasang({ st: b }); nanti(); lokal.forEach(f => f(a, b)); return a; }
export function dariServer(fn) { const b = fn(S.st); if (b !== S.st) { pasang({ st: b }); nanti(); } }
export const padaUbah = f => (lokal.add(f), () => lokal.delete(f));
export function atur(o) { pasang({ set: { ...S.set, ...o } }); tulis(K + 'set', S.set); }
// Buka catatan lain. isi: dipakai kalau tempatnya masih kosong.
export async function buka(buku, isi) { await simpanSekarang(); const st = (!isi && (await baca(slot(buku)))) || null; pasang({ buku, st: isi || (st ? rapi(st) : buku && buku.peran !== 'owner' ? kosong() : awal()) }); await Promise.all([tulis(K + 'buku', buku), simpanSekarang()]); }
export const gantiBuku = buku => { pasang({ buku }); tulis(K + 'buku', buku); };
export const isiSini = async () => { const s = await baca(slot(null)); return s ? rapi(s) : awal(); };
export const buangIsi = b => AsyncStorage.removeItem(slot(b)).catch(() => {});
if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('pagehide', () => timer && simpanSekarang());
