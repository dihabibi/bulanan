// Kunci dengan PIN 4 angka. Gunanya menahan orang yang meminjam HP, bukan pengganti kunci layar: isinya tidak dienkripsi.
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { atur, useStore } from '../store';
import { useC } from '../theme';
import { Amplop } from '../ui/amplop';
import { Grow, Gulir, Ikon, Judul, Kembali, Press, T, Tombol, useApl, useLayar } from '../ui/kit';

const acak = async (pin, garam) => { let s = garam + ':' + pin; const c = globalThis.crypto && globalThis.crypto.subtle; if (c) { let b = new TextEncoder().encode(s); for (let i = 0; i < 300; i++) b = new Uint8Array(await c.digest('SHA-256', b)); return Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); } let h = 5381; for (let k = 0; k < 2000; k++) for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return 'x' + h; };
function Tombolan({ onIsi, salah }) { // titik PIN dan papan angka
  const C = useC(), L = useLayar(), [p, setP] = useState(''), tekan = x => setP(q => (x === '<' ? q.slice(0, -1) : q.length < 4 ? q + x : q)), s = L.pendek ? 50 : L.h < 620 ? 56 : 68, g = L.pendek ? 10 : 16;
  useEffect(() => { if (p.length === 4) { const t = setTimeout(() => { onIsi(p); setP(''); }, 160); return () => clearTimeout(t); } }, [p]);
  useEffect(() => { if (Platform.OS !== 'web') return; const f = e => { if (/^\d$/.test(e.key)) tekan(e.key); else if (e.key === 'Backspace') tekan('<'); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  return <View style={{ alignItems: 'center', gap: L.pendek ? 12 : 20 }}><View accessible accessibilityLabel={`${p.length} dari 4 angka terisi`} style={{ flexDirection: 'row', gap: 16, height: 20 }}>{[0, 1, 2, 3].map(i => <View key={i} style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: salah ? C.awas : C.tinta, backgroundColor: i < p.length ? C.tinta : 'transparent' }} />)}</View><View style={{ flexDirection: 'row', flexWrap: 'wrap', width: s * 3 + g * 2, gap: g }}>{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'].map((x, i) => (x === '' ? <View key={i} style={{ width: s, height: s }} /> : <Press key={i} accessibilityLabel={x === '<' ? 'Hapus' : x} onPress={() => tekan(x)} style={{ width: s, height: s, borderRadius: s / 2, backgroundColor: x === '<' ? 'transparent' : C.kertas, alignItems: 'center', justifyContent: 'center' }}>{x === '<' ? <Ikon n="kiri" s={26} /> : <T w={6} s={26}>{x}</T>}</Press>))}</View></View>;
}
const Baris = ({ children }) => { const L = useLayar(); return <View style={{ flexDirection: L.pendek ? 'row' : 'column', alignItems: 'center', justifyContent: 'space-evenly', gap: 24 }}>{children}</View>; };
export function Terkunci({ onBuka }) {
  const { set } = useStore(), C = useC(), L = useLayar(), [n, setN] = useState(0), cek = async p => { if ((await acak(p, set.kunci.garam)) === set.kunci.hash) onBuka(); else setN(x => x + 1); };
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, zIndex: 120 }]}><Gulir maks={L.pendek ? 640 : 420} style={{ justifyContent: 'center' }}><Baris><View style={{ alignItems: 'center', gap: 12 }}><Amplop w="pokok" f={0.5} lebar={96} /><Judul s={26}>Masukkan PIN</Judul><T c={n ? C.awas : C.pudar} aria-live="polite">{n ? 'PIN-nya salah. Coba lagi.' : 'Catatanmu terkunci'}</T></View><Tombolan onIsi={cek} salah={n > 0} key={n} /></Baris></Gulir></View>;
}
export default function Kunci() {
  const { set } = useStore(), { tutup, pesan } = useApl(), C = useC(), L = useLayar(), [tahap, setTahap] = useState(set.kunci ? 'lama' : 'baru'), [satu, setSatu] = useState(''), [salah, setSalah] = useState('');
  const isi = async p => {
    setSalah(''); if (tahap === 'lama') { if ((await acak(p, set.kunci.garam)) === set.kunci.hash) setTahap('menu'); else setSalah('PIN-nya salah. Coba lagi.'); } else if (tahap === 'baru') { setSatu(p); setTahap('ulang'); }
    else if (p !== satu) { setSalah('Tidak sama. Ulangi dari awal.'); setTahap('baru'); } else { const garam = Math.random().toString(36).slice(2) + Date.now().toString(36); atur({ kunci: { garam, hash: await acak(p, garam) } }); tutup(); pesan({ t: 'Kunci menyala. PIN ditanya setiap aplikasi dibuka.' }); }
  };
  return <Gulir maks={L.pendek ? 640 : 420}><View style={{ alignSelf: 'flex-start' }}><Kembali /></View><Baris><View style={{ gap: 10, flexShrink: 1 }}><Judul style={{ textAlign: 'center' }}>{{ lama: 'Masukkan PIN lama', menu: 'Kunci aplikasi', baru: 'Buat PIN 4 angka', ulang: 'Ketik sekali lagi' }[tahap]}</Judul><T c={salah ? C.awas : C.pudar} style={{ textAlign: 'center' }}>{salah || (tahap === 'menu' ? 'Kunci sedang menyala.' : 'Kalau lupa PIN, masuk lagi dengan Google di browser lain. Catatan yang sudah online tetap ada.')}</T></View>{tahap === 'menu' ? <Grow style={{ width: '100%', gap: 10 }}><Tombol j="lembut" t="Ganti PIN" onPress={() => setTahap('baru')} /><Tombol j="awas" t="Matikan kunci" onPress={() => { atur({ kunci: null }); tutup(); pesan({ t: 'Kunci dimatikan' }); }} /></Grow> : <Tombolan key={tahap + salah} onIsi={isi} salah={!!salah} />}</Baris></Gulir>;
}
