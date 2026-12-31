import { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { angka, bulanDari, geser, MASUK, namaBulan, namaHari, semuaEnv, taruh, terbaru, txDi } from '../data/uang.js';
import { ambil, ubah, useStore } from '../store';
import { useC } from '../theme';
import { BarisTx } from '../ui/baris';
import { Gulir, Ikon, IkonBtn, Isian, IsianUang, Judul, Kartu, PilihAmplop, Pil, polos, Press, Rise, Sub, T, Tombol, useApl, useLayar } from '../ui/kit';

export default function Riwayat() {
  const { st } = useStore(), C = useC(), L = useLayar(), { b, kini, buka } = useApl(), [q, setQ] = useState(''), [s, setS] = useState('semua'), envs = semuaEnv(st), adaMasuk = Object.values(st.tx).some(t => t.e === MASUK), cari = q.trim().toLowerCase();
  // Mencari: di semua bulan. Tidak mencari: bulan yang dipilih saja.
  const hari = useMemo(() => { const m = new Map(); for (const t of (cari ? Object.values(st.tx) : txDi(st, b)).filter(t => (s === 'semua' || t.e === s) && (!cari || t.n.toLowerCase().includes(cari) || String(t.j).includes(cari.replace(/\D/g, '') || 'x'))).sort(terbaru).slice(0, 400)) m.set(t.d, [...(m.get(t.d) || []), t]); return [...m]; }, [st, b, s, cari]);
  return (
    <Gulir maks={760}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><Judul>Riwayat</Judul><Press onPress={() => buka('pilihbulan')} accessibilityLabel={`${namaBulan(b, true)}, ganti bulan`} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}><T w={6}>{namaBulan(b, true)}</T><Ikon n="bawah" s={18} /></Press></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingLeft: 16, paddingRight: 4, borderRadius: 16, backgroundColor: C.kertas }}><Ikon n="cari" s={20} /><TextInput accessibilityLabel="Cari catatan" placeholder="Cari catatan, misalnya popok" placeholderTextColor={C.pudar} value={q} onChangeText={setQ} autoCorrect={false} enterKeyHint="search" style={[{ flex: 1, minWidth: 0, height: 52, padding: 0, fontFamily: 'G4', fontSize: 17, color: C.tinta }, polos]} />{!!q && <IkonBtn n="tutup" s={20} l="Hapus pencarian" onPress={() => setQ('')} />}</View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -L.pad, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: L.pad }}>{[{ id: 'semua', n: 'Semua' }, ...envs, ...(adaMasuk ? [{ id: MASUK, n: 'Uang masuk' }] : [])].map(e => <Pil key={e.id} t={e.n} on={s === e.id} onPress={() => setS(e.id)} />)}</ScrollView>
      {!hari.length && <T k>{cari ? 'Tidak ada catatan yang cocok. Coba kata lain, atau pilih Semua.' : 'Belum ada catatan di sini.'}</T>}
      {hari.map(([d, l], i) => <Rise key={d + s} d={Math.min(i, 6) * 60} y={16}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 6 }}><Sub s={17}>{namaHari(d, kini)}{bulanDari(d).slice(0, 4) !== kini.slice(0, 4) ? ' ' + d.slice(0, 4) : ''}</Sub><T k>{angka(l.filter(t => t.e !== MASUK).reduce((a, t) => a + t.j, 0))}</T></View><Kartu role="list">{l.map((t, j) => <BarisTx key={t.id} t={t} i={j} akhir={j === l.length - 1} />)}</Kartu></Rise>)}
    </Gulir>
  );
}

// Mengubah atau menghapus satu catatan (lembar bawah)
export function UbahTx({ id }) {
  const { st } = useStore(), { tutup, pesan, kini } = useApl(), C = useC(), [t, setT] = useState(() => ambil().st.tx[id]), envs = semuaEnv(st); if (!t) return <T k>Catatan ini sudah dihapus.</T>; const gaji = t.e === MASUK, set = o => setT(x => ({ ...x, ...o }));
  const simpan = () => { ubah(s => taruh(s, 'tx', { ...t, n: t.n.trim() || 'Tanpa nama' })); tutup(); pesan({ t: 'Perubahan disimpan' }); };
  const hapus = () => { const dulu = ambil().st.tx[id]; ubah(s => { const tx = { ...s.tx }; delete tx[id]; return { ...s, tx }; }); tutup(); pesan({ t: `${t.n} dihapus`, aksi: { t: 'Batalkan', f: () => ubah(s => taruh(s, 'tx', dulu)) } }); };
  return <><Isian label="Catatan" value={t.n} onChangeText={n => set({ n: n.slice(0, 60) })} /><IsianUang label="Jumlah" v={t.j} onChange={j => set({ j })} />{!gaji && <View style={{ gap: 6 }}><T w={6}>Amplop</T><PilihAmplop envs={envs} v={t.e} onChange={e => set({ e })} /></View>}
    <View style={{ gap: 6 }}><T w={6}>Tanggal</T><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.kertas, borderRadius: 16, padding: 6 }}><IkonBtn n="kiri" l="Sehari sebelumnya" onPress={() => set({ d: geser(t.d, -1) })} /><T w={6} s={17}>{namaHari(t.d, kini)}</T><IkonBtn n="kanan" l="Sehari sesudahnya" onPress={() => t.d < kini && set({ d: geser(t.d, 1) })} style={{ opacity: t.d < kini ? 1 : 0.3 }} /></View></View>
    <View style={{ flexDirection: 'row', gap: 10 }}><Tombol j="awas" t="Hapus" outer={{ flex: 1 }} onPress={hapus} /><Tombol t="Simpan" outer={{ flex: 2 }} off={!t.j} onPress={simpan} /></View></>;
}
