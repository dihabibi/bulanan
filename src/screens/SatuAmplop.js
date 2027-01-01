import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { bulanDari, bulanLain, buang, idBaru, jatahDi, jatahId, namaBulan, pastiMulai, pindahJatah, ringkas, rp, semuaEnv, taruh, terbaru, txDi, ubahIsi, WARNA } from '../data/uang.js';
import { net } from '../cloud/online';
import { ambil, ubah, useStore } from '../store';
import { useC } from '../theme';
import { Amplop, IsiAmplop, Sobek } from '../ui/amplop';
import { BarisTx } from '../ui/baris';
import { Dua, Gulir, Hitung, IkonBtn, Isian, IsianUang, Judul, Kembali, PilihAmplop, Pil, Press, Rise, Sub, T, Tombol, useApl, useLayar } from '../ui/kit';

export default function SatuAmplop({ id }) {
  const { st } = useStore(), C = useC(), L = useLayar(), { b, kini, buka, tutup, peran } = useApl(), R = useMemo(() => ringkas(st, b, kini), [st, b, kini]), e = R.envs.find(x => x.id === id), [w, setW] = useState(0), l = useMemo(() => txDi(st, b).filter(t => t.e === id).sort(terbaru), [st, b, id]); if (!e) return null;
  const x = (st.jatah[jatahId(b, id)] || {}).x || 0, tambal = e.sisa <= 0, [a] = C.env[e.w] || C.env.jingga, punya = peran === 'semua', m = L.dua ? 0 : -L.pad, bagian = <><Sub style={{ paddingVertical: 6 }}>{l.length ? `${l.length} catatan ${b === bulanDari(kini) ? 'bulan ini' : namaBulan(b)}` : 'Belum ada catatan'}</Sub><View role="list">{l.map((t, i) => <BarisTx key={t.id} t={t} tgl i={i} akhir={i === l.length - 1} />)}</View>{!l.length && <T k>Catatan yang masuk ke amplop ini akan muncul di sini.</T>}</>;
  return (
    <Gulir style={{ paddingBottom: L.dua ? L.pad : 0 }}>
      <View style={{ flex: 1, flexDirection: L.dua ? 'row' : 'column', gap: L.dua ? 40 : 0 }}>
        <View style={L.dua && { flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><IkonBtn n="kiri" l="Kembali" s={26} c={C.at} onPress={() => tutup()} style={{ marginLeft: -10 }} /><T w={6} s={17} c={C.at}>{namaBulan(b, true)}</T></View>
          <Rise y={60} ms={700} d={120} style={{ marginTop: 12, marginHorizontal: 18, marginBottom: -66 }}><View onLayout={x => setW(x.nativeEvent.layout.width)}>{w > 0 && <Sobek lebar={w} warna={C.slip} />}<View style={{ backgroundColor: C.slip, paddingHorizontal: 22, paddingTop: 16, paddingBottom: 92 }}><T w={6} s={17} c={C.at}>{e.lewat ? `Amplop ${e.n} lewat` : `Sisa amplop ${e.n}`}</T><Hitung n={Math.abs(e.sisa)} w={7} s={Math.min(50, Math.max(32, L.iw * (L.dua ? 0.045 : 0.108)))} c={e.lewat ? '#A81E3B' : C.at} /><T c={C.at}>{x ? `dari jatah ${rp(e.jatah - x)}, ditambah sisa ${namaBulan(bulanLain(b, -1))} ${rp(x)}` : `dari jatah ${rp(e.jatah)}`}</T></View></View></Rise>
          <View style={{ marginHorizontal: m, borderBottomLeftRadius: L.dua ? 22 : 0, borderBottomRightRadius: L.dua ? 22 : 0, overflow: 'hidden' }}><Svg width="100%" height={64} viewBox="0 0 390 64" preserveAspectRatio="none" style={{ display: 'block' }} aria-hidden><Path d="M0 14Q0 0 16 6L186 60Q195 63 204 60L374 6Q390 0 390 14V65H0Z" fill={a} /></Svg><View style={{ marginTop: -1, backgroundColor: a, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 22, gap: 10 }}>{punya && <><View style={{ flexDirection: 'row', gap: 10 }}><Tombol kecil t="Ubah isi" latar={C.at} warna="#FFFFFF" outer={{ flex: 1 }} style={{ minHeight: 52 }} onPress={() => buka('isi', { id })} /><Tombol kecil t={tambal ? 'Ambil dari amplop lain' : 'Pindahkan sisa'} latar="rgba(255,255,255,0.5)" warna={C.at} outer={{ flex: 1 }} style={{ minHeight: 52 }} onPress={() => buka('pindah', tambal ? { ke: id } : { dari: id })} /></View><Tombol kecil j="polos" t="Ubah nama atau warna" warna={C.at} onPress={() => buka('ubahamplop', { id })} /></>}</View></View>
        </View>
        <View style={{ flex: L.dua ? 1 : undefined, flexGrow: 1, backgroundColor: C.kertas, marginHorizontal: m, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, borderRadius: L.dua ? 22 : 0 }}>{bagian}</View>
      </View>
    </Gulir>
  );
}

// Membetulkan uang di dalam amplop (lembar bawah). Jatah dan sisa bulan lalu dipisah supaya kelihatan yang salah yang mana.
export function Isi({ id }) {
  const { st } = useStore(), { b, kini, tutup, pesan } = useApl(), e = ringkas(st, b, kini).envs.find(z => z.id === id), q = st.jatah[jatahId(b, id)] || {}, x0 = Math.max(0, (q.x || 0) + Math.min(0, q.j || 0)), [j, setJ] = useState(e ? e.jatah - x0 : 0), [x, setX] = useState(x0); if (!e) return null;
  const sisa = j + x - e.pakai, simpan = () => { const dulu = ambil().st; ubah(s => ubahIsi(s, b, id, j, x)); tutup(); pesan({ t: `Isi ${e.n} jadi ${rp(j + x)}`, aksi: { t: 'Batalkan', f: () => ubah(s => ({ ...s, jatah: dulu.jatah })) } }); };
  return <><IsianUang label={`Jatah ${e.n} ${namaBulan(b)}`} v={j} onChange={setJ} autoFocus={!x0} />{x0 > 0 && <IsianUang label={`Tambahan dari sisa ${namaBulan(bulanLain(b, -1))}`} v={x} onChange={setX} />}
    <T k>{e.pakai ? `Sudah terpakai ${rp(e.pakai)}, jadi ` : ''}{e.pakai ? 's' : 'S'}isanya {sisa < 0 ? `kurang ${rp(-sisa)}` : rp(sisa)}.</T>
    <Tombol t="Simpan" off={j === e.jatah - x0 && x === x0} onPress={simpan} /></>;
}
// Memindahkan jatah antar amplop (lembar bawah)
export function Pindah({ dari: d0, ke: k0, j: j0 }) {
  const { st } = useStore(), { b, kini, tutup, pesan } = useApl(), R = ringkas(st, b, kini).envs, kaya = [...R].sort((a, z) => z.sisa - a.sisa), [ke, setKe] = useState(k0 || (kaya.find(e => e.id !== d0) || {}).id), [dari, setDari] = useState(d0 || (kaya.find(e => e.id !== k0) || {}).id), [j, setJ] = useState(j0 || 100000), n = id => (st.env[id] || {}).n, [lain, setLain] = useState(false);
  if (R.length < 2) return <T k>Buat satu amplop lagi dulu, baru jatahnya bisa dipindah.</T>;
  const pindah = () => { const dulu = ambil().st; ubah(s => pindahJatah(s, b, dari, ke, j)); tutup(); pesan({ t: `${rp(j)} pindah ke ${n(ke)}`, aksi: { t: 'Batalkan', f: () => ubah(s => ({ ...s, jatah: dulu.jatah })) } }); };
  return <><View style={{ gap: 8 }}><T w={6}>Diambil dari</T><PilihAmplop envs={R.filter(e => e.id !== ke || !k0)} v={dari} onChange={id => { setDari(id); if (id === ke) setKe(kaya.find(e => e.id !== id).id); }} /><T s={15} k>Sisa {n(dari)} {rp((R.find(e => e.id === dari) || { sisa: 0 }).sisa)}</T></View>
    <View style={{ gap: 8 }}><T w={6}>Dipindah ke</T><PilihAmplop envs={R.filter(e => e.id !== dari)} v={ke} onChange={setKe} /></View>
    <View style={{ gap: 8 }}><T w={6}>Sebanyak</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[...new Set([j0, 50000, 100000, 200000].filter(Boolean))].sort((a, z) => a - z).map(x => <Pil key={x} t={rp(x)} on={!lain && x === j} onPress={() => { setLain(false); setJ(x); }} />)}<Pil t="Jumlah lain" on={lain} onPress={() => setLain(true)} /></View>{lain && <IsianUang v={j} onChange={setJ} autoFocus accessibilityLabel="Jumlah yang dipindah" />}</View>
    <Tombol t={`Pindahkan ${rp(j)}`} off={!j || !dari || !ke} onPress={pindah} /></>;
}
const NAMA = { pokok: 'Biru', anak: 'Merah muda', pribadi: 'Kuning', simpan: 'Hijau', jingga: 'Jingga', ungu: 'Ungu', langit: 'Langit' };
export function UbahAmplop({ id }) { // membuat amplop baru, atau mengubah yang ada
  const { st } = useStore(), C = useC(), L = useLayar(), { b, tutup, pesan, kosongDua } = useApl(), lama = id && st.env[id], pakai = semuaEnv(st).map(e => e.w), [n, setN] = useState(lama ? lama.n : ''), [w, setW] = useState(lama ? lama.w : WARNA.find(x => !pakai.includes(x)) || 'jingga'), [j, setJ] = useState(lama ? jatahDi(st, b, id) - ((st.jatah[jatahId(b, id)] || {}).x || 0) : 300000), nama = n.trim(), dobel = semuaEnv(st).some(e => e.id !== id && e.n.toLowerCase() === nama.toLowerCase()), isi = id ? Object.values(st.tx).filter(t => t.e === id).length : 0;
  const simpan = () => {
    const k = id || idBaru(), o = lama ? lama.o : Math.max(-1, ...Object.values(st.env).map(e => e.o)) + 1;
    ubah(s0 => { const s = pastiMulai(taruh(s0, 'env', { ...(lama || {}), id: k, n: nama, w, o }), b), q = s.jatah[jatahId(b, k)] || { id: jatahId(b, k), b, e: k, x: 0 }; return taruh(s, 'jatah', { ...q, j }); });
    if (!id) net.amplopBaru(k); tutup(); pesan({ t: id ? 'Amplop diperbarui' : `Amplop ${nama} dibuat` });
  };
  const hapus = () => { const dulu = ambil().st; ubah(s => (isi ? taruh(s, 'env', { ...s.env[id], arsip: true }) : buang(buang(s, 'env', id), 'jatah', ...Object.keys(s.jatah).filter(k => s.jatah[k].e === id)))); kosongDua(); pesan({ t: `Amplop ${lama.n} dihapus`, aksi: { t: 'Batalkan', f: () => ubah(s => ({ ...s, env: { ...s.env, [id]: dulu.env[id] }, jatah: { ...s.jatah, ...Object.fromEntries(Object.entries(dulu.jatah).filter(([, x]) => x.e === id)) } })) } }); };
  const lebar = L.pendek ? 150 : 210;
  return <Gulir><Kembali /><Dua><><Judul>{id ? 'Ubah amplop' : 'Amplop baru'}</Judul><View style={{ alignItems: 'center' }}><Amplop key={w} w={w} f={0.94} lebar={lebar}><IsiAmplop e={{ n: nama || 'Liburan', sisa: j, jatah: j }} lebar={lebar} /></Amplop></View></>
    <><Isian label="Nama amplop" placeholder="Misalnya Liburan" value={n} maxLength={18} onChangeText={setN} />{dobel && <T c={C.awas} w={6}>Sudah ada amplop dengan nama ini.</T>}
      <View style={{ gap: 8 }}><T w={6}>Warna</T><View role="radiogroup" aria-label="Warna" style={{ flexDirection: 'row', gap: 8 }}>{WARNA.map(x => <Press key={x} role="radio" aria-checked={x === w} accessibilityLabel={NAMA[x]} onPress={() => setW(x)} outer={{ flex: 1 }} style={{ height: 48, borderRadius: 14, backgroundColor: C.env[x][0], borderWidth: 3, borderColor: x === w ? C.tinta : 'transparent' }} />)}</View></View>
      <IsianUang label="Jatah sebulan" v={j} onChange={setJ} /><Tombol t={id ? 'Simpan' : 'Buat amplop'} off={!nama || dobel} onPress={simpan} />
      {id && semuaEnv(st).length > 1 && <Tombol j="polos" t="Hapus amplop ini" warna={C.awas} onPress={hapus} />}{id && isi > 0 && <T s={14} k style={{ textAlign: 'center' }}>{isi} catatan di dalamnya tetap tersimpan di Riwayat.</T>}</></Dua></Gulir>;
}
