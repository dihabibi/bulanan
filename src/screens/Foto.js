import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming, ReduceMotion } from 'react-native-reanimated';
import { jadiTx } from '../data/catat.js';
import { bacaNota } from '../data/nota.js';
import { angka, namaTgl, rp, semuaEnv } from '../data/uang.js';
import { adaKamera, Kamera, pilihFoto } from '../alat/kamera';
import { bacaFoto, gambarDari, siapkan } from '../alat/ocr';
import { ambil, useStore } from '../store';
import { IO, useC } from '../theme';
import { BarisPilih } from '../ui/baris';
import { Dua, Gulir, Ikon, IkonBtn, Judul, Kartu, Kembali, polos, Press, Rise, T, Tombol, useApl, useLayar } from '../ui/kit';

const G = '#0F1430', P = '#FFFFFF', KUNING = '#FFD75E';
export default function Foto() {
  const L = useLayar(), { tutup, ganti, pesan, kini } = useApl(), cam = useRef(null), hidup = useRef(true), [ada, setAda] = useState(adaKamera ? 'tunggu' : 'tidak'), [bisa, setBisa] = useState({}), [nyala, setNyala] = useState(false), [baca, setBaca] = useState(null), v = useSharedValue(0);
  useEffect(() => { siapkan() && siapkan().catch(() => {}); return () => { hidup.current = false; }; }, []); useEffect(() => { if (baca === null) { v.value = 0; return; } v.value = withRepeat(withTiming(1, { duration: 1500, easing: IO, reduceMotion: ReduceMotion.Never }), -1, true); }, [baca === null]);
  const garis = useAnimatedStyle(() => ({ top: `${4 + 92 * v.value}%` })), proses = async gambar => {
    if (!gambar) return; setBaca(0); try { const l = await bacaFoto(gambar, p => hidup.current && setBaca(p)); if (!hidup.current) return; const n = bacaNota(ambil().st, l, kini); if (n.item.length) return ganti('hasilnota', { n }); setBaca(null); pesan({ t: 'Nota ini belum terbaca. Dekatkan kameranya, dan pastikan terang serta tidak goyang.' }); } catch (e) { if (hidup.current) { setBaca(null); pesan({ t: e.message }); } }
  }, galeri = async k => { const f = await pilihFoto(k); if (f) try { await proses(await gambarDari(f)); } catch (e) { pesan({ t: e.message }); } }, jepret = () => { if (baca !== null) return; if (ada === 'siap') proses(cam.current.ambil()); else galeri(true); };
  const kaki = { flexDirection: L.pendek ? 'column' : 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: L.pendek ? 0 : 28, paddingTop: L.pendek ? 14 : 18, paddingBottom: L.pendek ? 14 : 24, width: L.pendek ? 128 : '100%', maxWidth: 560, alignSelf: L.pendek ? 'stretch' : 'center' }, sisi = { width: 96, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9 }, sudut = [[{ left: 0, top: 0 }, 'M4 34V12Q4 4 12 4H34'], [{ right: 0, top: 0 }, 'x'], [{ left: 0, bottom: 0 }, 'x'], [{ right: 0, bottom: 0 }, 'x']];
  return (
    <View style={{ flex: 1, backgroundColor: G, flexDirection: L.pendek ? 'row' : 'column' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, paddingBottom: L.pendek ? 12 : 10 }}><IkonBtn n="tutup" l="Tutup kamera" c={P} onPress={() => tutup()} />{!L.pendek && <><T w={6} c={P} aria-live="polite" style={{ flex: 1, textAlign: 'center' }}>{baca === null ? 'Paskan nota di dalam bingkai' : baca ? `Membaca nota, ${Math.round(baca * 100)}%` : 'Menyiapkan pembaca nota'}</T><View style={{ width: 44 }} /></>}</View>
      <View style={{ flex: 1, minHeight: 0, marginHorizontal: L.pendek ? 0 : 16, marginVertical: L.pendek ? 12 : 0, borderRadius: 20, overflow: 'hidden', backgroundColor: '#2B3157', alignItems: 'center', justifyContent: 'center' }}>
        {adaKamera && ada !== 'izin' && ada !== 'tidak' && <Kamera ref={cam} beku={baca !== null} onSiap={b => { setBisa(b); setAda('siap'); }} onGagal={k => setAda(k === 'izin' ? 'izin' : 'tidak')} />}
        {(ada === 'izin' || ada === 'tidak') && baca === null && <View style={{ padding: 28, maxWidth: 360, gap: 14 }}><T w={7} s={20} c={P} style={{ textAlign: 'center' }}>{ada === 'izin' ? 'Izin kamera ditolak' : 'Kamera tidak ditemukan'}</T><T c={P} style={{ textAlign: 'center' }}>{ada === 'izin' ? 'Nyalakan lagi izinnya di pengaturan browser, atau pilih foto notanya dari galeri.' : 'Pilih foto notanya dari galeri.'}</T><Tombol kecil t="Pilih foto" latar={P} warna="#1B2566" onPress={() => galeri()} /></View>}
        {(ada === 'siap' || baca !== null) && <View pointerEvents="none" style={{ position: 'absolute', top: L.pendek ? 14 : '7%', bottom: L.pendek ? 14 : '7%', width: '88%', maxWidth: 460 }}>{sudut.map(([s], i) => <View key={i} style={[{ position: 'absolute', width: 34, height: 34, borderColor: KUNING, borderTopWidth: s.top === 0 ? 4 : 0, borderBottomWidth: s.bottom === 0 ? 4 : 0, borderLeftWidth: s.left === 0 ? 4 : 0, borderRightWidth: s.right === 0 ? 4 : 0, borderTopLeftRadius: s.top === 0 && s.left === 0 ? 10 : 0, borderTopRightRadius: s.top === 0 && s.right === 0 ? 10 : 0, borderBottomLeftRadius: s.bottom === 0 && s.left === 0 ? 10 : 0, borderBottomRightRadius: s.bottom === 0 && s.right === 0 ? 10 : 0 }, s]} />)}{baca !== null && <Animated.View style={[{ position: 'absolute', left: 0, right: 0, height: 4, borderRadius: 2, backgroundColor: KUNING }, garis]} />}</View>}
      </View>
      <View style={kaki}><Press accessibilityLabel="Pilih dari galeri" disabled={baca !== null} onPress={() => galeri()} style={[sisi, { opacity: baca !== null ? 0.4 : 1 }]}><Ikon n="gambar" c={P} /><T w={6} c={P}>Galeri</T></Press><Press accessibilityLabel="Ambil foto" disabled={baca !== null} onPress={jepret} style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 5, borderColor: P, padding: 5, opacity: baca !== null ? 0.4 : 1 }}><View style={{ flex: 1, borderRadius: 40, backgroundColor: P }} /></Press>{bisa.lampu ? <Press accessibilityLabel="Lampu" aria-pressed={nyala} onPress={async () => setNyala(await cam.current.lampu())} style={[sisi, { justifyContent: 'flex-end' }]}><Ikon n="kilat" c={nyala ? KUNING : P} /><T w={6} c={nyala ? KUNING : P}>Lampu</T></Press> : <View style={{ width: 96, height: L.pendek ? 48 : 0 }} />}</View>
    </View>
  );
}

// Hasil bacaan. Angka yang meragukan ditaruh di atas dan bisa dibetulkan langsung.
export function HasilNota({ n }) {
  const { st } = useStore(), C = useC(), { catat, kosongDua, kini, ganti } = useApl(), [l, setL] = useState(() => [...n.item.filter(x => x.ragu), ...n.item.filter(x => !x.ragu)].map((x, i) => ({ ...x, i }))), total = l.reduce((a, x) => a + x.j, 0), pas = !n.total || total === n.total, set = (i, o) => setL(a => a.map(x => (x.i === i ? { ...x, ...o } : x))), envs = semuaEnv(st).map(e => ({ ...e, t: l.filter(x => x.e === e.id).reduce((a, x) => a + x.j, 0) })).filter(e => e.t), ragu = l.filter(x => x.ragu).length, asli = useRef(JSON.stringify(l.map(x => x.j))), paksa = n.paksa && asli.current === JSON.stringify(l.map(x => x.j));
  const simpan = () => { const siap = l.filter(x => x.j > 0 && x.n.trim()); kosongDua(); catat(jadiTx(siap.map(x => ({ ...x, d: n.d })), 'foto'), 620); };
  const isian = x => <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 4 }}><TextInput accessibilityLabel={`Nama barang ${x.i + 1}`} value={x.n} onChangeText={t => set(x.i, { n: t.slice(0, 48) })} style={[{ flex: 1, minWidth: 0, height: 44, padding: 0, fontFamily: 'G6', fontSize: 16, color: C.tinta }, polos]} /></View>;
  return (
    <Gulir><Kembali /><Dua>
      <><View><Judul>{n.toko ? n.toko.replace(/\b\w+/g, w => w[0] + w.slice(1).toLowerCase()) : 'Hasil nota'}</Judul><T k style={{ marginTop: 4 }}>{n.d === kini ? 'Hari ini' : namaTgl(n.d)}, {l.length} barang terbaca</T></View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{envs.map(e => <Rise key={e.id} y={16} style={{ flexGrow: 1, flexBasis: 100, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: (C.env[e.w] || C.env.jingga)[0] }}><T w={6} s={15} lh={1.25} c={C.at} numberOfLines={1}>{e.n}</T><T w={7} s={18} c={C.at} numberOfLines={1}>{rp(e.t)}</T></Rise>)}</View>
        {ragu > 0 && <View style={{ borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16, backgroundColor: C.awasL }}><T w={6} lh={1.3} c={C.awas}>{ragu === 1 ? 'Satu angka' : `${ragu} angka`} kurang jelas dan ditaruh paling atas. Ketuk angkanya untuk membetulkan.</T></View>}</>
      <><Kartu>{l.map((x, i) => <View key={x.i} style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1, minWidth: 0 }}><BarisHasil x={x} i={i} isian={isian(x)} set={set} akhir={false} /></View><IkonBtn n="tutup" s={18} c={C.pudar} l={`Buang ${x.n}`} onPress={() => setL(a => a.filter(y => y.i !== x.i))} style={{ width: 34, marginRight: -10 }} /></View>)}
          <View style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T w={7} s={18}>Jumlah</T><T w={7} s={18}>{rp(total)}</T></View></Kartu>
        {n.total > 0 && (paksa ? <T w={6}>Satu angka disesuaikan supaya jumlahnya sama dengan total nota, {rp(n.total)}. Cek yang ditandai.</T> : pas ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Ikon n="cek" s={20} /><T>Sama dengan total yang tertulis di nota.</T></View> : <T w={6} c={C.awas}>Total di nota tertulis {rp(n.total)}. Cek lagi angkanya.</T>)}
        <Tombol t={envs.length > 1 ? `Simpan ke ${envs.length} amplop` : envs.length ? `Simpan ke ${envs[0].n}` : 'Simpan'} off={!l.some(x => x.j > 0)} onPress={simpan} /><Tombol j="polos" t="Foto ulang" style={{ minHeight: 48 }} onPress={() => ganti('foto')} /></>
    </Dua></Gulir>
  );
}
function BarisHasil({ x, i, isian, set }) { // nama dan harga bisa diketik ulang
  const C = useC(); return <BarisPilih i={i} x={x} onAmplop={e => set(x.i, { e })} nama={isian} harga={<TextInput accessibilityLabel={`Harga ${x.n}`} inputMode="numeric" value={x.j ? angka(x.j) : ''} placeholder="0" onChangeText={t => set(x.i, { j: Math.min(1e10, parseInt(t.replace(/\D/g, ''), 10) || 0), ragu: false })} style={[{ width: 78, height: 44, padding: 0, textAlign: 'right', fontFamily: 'G7', fontSize: 16, color: x.ragu ? C.awas : C.tinta }, x.ragu && { textDecorationLine: 'underline' }, polos]} />} />;
}
