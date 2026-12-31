import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as Tx } from 'react-native-svg';
import { angka, bulanDari, bulanLain, hariKe, jumlahHari, namaBulan, ringkas, rp, sisaHarian, terpakaiSampai, txDi } from '../data/uang.js';
import { useStore } from '../store';
import { useC } from '../theme';
import { Dua, Gulir, Judul, Kartu, Muncul, Rise, Sub, T, Tombol, useApl } from '../ui/kit';
import { Geser } from '../ui/geser';

// Membandingkan dengan bulan sebelumnya sampai tanggal yang sama. Tanpa bulan sebelumnya: dibandingkan dengan jalur rata.
let ingat = {}; // dipakai beberapa bagian layar sekaligus, jadi dihitung sekali
export function useBanding() {
  const { st } = useStore(), { b, kini } = useApl();
  return useMemo(() => { if (ingat.st !== st || ingat.b !== b || ingat.kini !== kini) ingat = { st, b, kini, v: banding(st, b, kini) }; return ingat.v; }, [st, b, kini]);
}
function banding(st, b, kini) {
    const kb = bulanDari(kini), R = ringkas(st, b, kini), lalu = bulanLain(b, -1), ada = txDi(st, lalu).some(t => R.envs.some(e => e.id === t.e)), h = b === kb ? hariKe(kini) : jumlahHari(b), perL = ada ? terpakaiSampai(st, lalu, b === kb ? h : 31) : {}, totL = R.envs.reduce((a, e) => a + (perL[e.id] || 0), 0), selisih = totL - R.pakai, n = namaBulan(lalu), H = sisaHarian(st, b, kini), HL = ada ? sisaHarian(st, lalu, kini) : null, N = jumlahHari(b);
    const kalimat = !R.pakai ? 'Belum ada pengeluaran bulan ini' : ada ? (selisih === 0 ? `Sama dengan ${n}` : `Kamu lebih ${selisih > 0 ? 'hemat' : 'boros'} ${rp(Math.abs(selisih))} daripada ${n}`) : `Terpakai ${rp(R.pakai)} dari ${rp(R.jatah)}`;
    return { R, h, ada, perL, n, kalimat, kini: H.l, awal: H.awal, lain: HL ? HL.l : Array.from({ length: N }, (_, i) => H.awal * (1 - (i + 1) / N)), namaLain: HL ? n : 'Rata tiap hari', maks: Math.max(H.awal, HL ? HL.awal : 0, 1) };
}
const bagus = v => { const p = 10 ** Math.floor(Math.log10(v)), x = v / p; return (x >= 5 ? 5 : x >= 2 ? 2 : 1) * p; }, pendek = v => (v >= 1e6 ? `${String(+(v / 1e6).toFixed(1)).replace('.', ',')} juta` : v >= 1e3 ? `${angka(v / 1e3)} ribu` : String(v));
export function Grafik({ lebar, hari }) {
  const C = useC(), { b } = useApl(), D = useBanding(), W = Math.max(200, Math.min(620, lebar)), H = Math.max(130, W * 0.46), ab = 8, X = d => 6 + ((d - 1) * (W - 14)) / 30, Y = v => 18 + (1 - Math.max(0, v) / D.maks) * (H - 18 - ab), jalur = l => l.map((v, i) => `${i ? 'L' : 'M'}${X(i + 1).toFixed(1)} ${Y(v).toFixed(1)}`).join(''), g = bagus(D.maks / 2), garis = [g, 2 * g, 3 * g].filter(v => v < D.maks * 0.98), n = D.kini.length, t = hari ?? n, vk = D.kini[t - 1], vl = D.lain[Math.min(t, D.lain.length) - 1], yu = n ? Y(D.kini[n - 1]) : 0, xu = X(Math.max(1, n)), kanan = xu > W * 0.7, jauh = n ? Math.abs(yu - Y(D.lain[Math.min(n, D.lain.length) - 1])) : 99, atas = !n || yu <= Y(D.lain[Math.min(n, D.lain.length) - 1]), yn = Math.max(14, atas || jauh > 30 ? yu - 8 : yu + 20), lt = t => t.length * 7.6, xn = kanan ? xu - 10 - lt(namaBulan(b)) : xu + 11;
  // Nama garis pembanding ditaruh di tempat yang tidak menimpa garis atau tulisan lain, dicari dari kanan
  const nl = (() => { const w = lt(D.namaLain), tabrak = (x, y, a, c, l) => x < a + l && x + w > a && Math.abs(y - c) < 16; for (let i = D.lain.length - 1; i > 6; i--) { const x = X(i + 1) - w, d = [D.lain, D.kini].flatMap(a => a.map((v, k) => [X(k + 1), Y(v)])).filter(q => q[0] >= x - 12 && q[0] <= x + w + 4), y = Math.min(...d.map(q => q[1])) - 7; if (y < 14 || x < 4 || garis.some(v => tabrak(x, y, W - 48, Y(v) - 5, 48)) || (n && tabrak(x, y, xn, yn, lt(namaBulan(b))))) continue; return { x, y }; } return null; })();
  return <Svg width={W} height={H} role="img" aria-label={`Grafik sisa uang belanja ${namaBulan(b)}. ${D.kalimat}.`}>
    {[0, ...garis].map(v => <Line key={v} x1="0" x2={W} y1={Y(v)} y2={Y(v)} stroke={C.garis} strokeWidth="1" />)}{garis.map(v => <Tx key={v} x={W} y={Y(v) - 5} textAnchor="end" fontFamily="G4" fontSize="12.5" fill={C.pudar}>{pendek(v)}</Tx>)}
    <Path d={jalur(D.lain)} stroke={C.pudar} strokeWidth="2" strokeDasharray="6 4" strokeLinejoin="round" fill="none" opacity="0.75" />
    {n > 0 && <Path d={(n === 1 ? `M0 ${Y(D.awal).toFixed(1)}L` : 'M') + jalur(D.kini).slice(1)} stroke={C.aksi} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none" />}
    {hari != null && <Line x1={X(t)} x2={X(t)} y1="4" y2={H - ab} stroke={C.tinta} strokeWidth="1" opacity="0.5" />}
    {hari != null && vl !== undefined && <Circle cx={X(t)} cy={Y(vl)} r="4" fill={C.pudar} stroke={C.kertas} strokeWidth="2" />}{vk !== undefined && <Circle cx={X(t)} cy={Y(vk)} r="6" fill={C.aksi} stroke={C.kertas} strokeWidth="2" />}
    {n > 0 && <Tx x={xn} y={yn} fontFamily="G6" fontSize="13.5" fill={C.tinta}>{namaBulan(b)}</Tx>}
    {nl && <Tx x={nl.x} y={nl.y} fontFamily="G6" fontSize="13.5" fill={C.pudar}>{D.namaLain}</Tx>}
  </Svg>;
}

export default function Rekap() {
  const { st } = useStore(), C = useC(), A = useApl(), { b, kini, buka, peran } = A, D = useBanding(), { R } = D, [w, setW] = useState(0), [hari, setHari] = useState(null), t = hari ?? D.h, vk = D.kini[t - 1], vl = D.lain[Math.min(t, D.lain.length) - 1], kb = bulanDari(kini), skala = Math.max(1, ...R.envs.map(e => Math.max(e.pakai, D.perL[e.id] || 0))), habis = b < kb, besar = useMemo(() => txDi(st, b).filter(x => R.envs.some(e => e.id === x.e)).sort((a, z) => z.j - a.j).slice(0, 3), [st, b]);
  return (
    <Gulir><Dua bagi={[1, 1]}>
      <><Judul>{b === kb && D.ada && R.pakai ? `Sampai tanggal ${D.h}, ${D.kalimat[0].toLowerCase()}${D.kalimat.slice(1)}` : D.kalimat}</Judul>
        <Muncul i={1}><Kartu style={{ borderRadius: 20, paddingVertical: 16 }}><Sub s={17} style={{ marginBottom: 8 }}>Sisa uang belanja per tanggal</Sub><View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ minHeight: 130 }}>{w > 0 && <Grafik lebar={w} hari={t} />}</View><Geser l="Pilih tanggal" min={1} max={jumlahHari(b)} v={t} onChange={setHari} /><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T w={6} s={15}>Tanggal {t}</T><View style={{ alignItems: 'flex-end' }}>{vk !== undefined && <T s={15}>{namaBulan(b)} <T w={7} s={15}>{rp(vk)}</T></T>}{vl !== undefined && <T s={15} k>{D.namaLain} {rp(vl)}</T>}</View></View></Kartu></Muncul></>
      <><Muncul i={2} style={{ gap: 14 }}><View><Sub>Terpakai {rp(R.pakai)}</Sub>{D.ada && <T s={15} k>Garis tegak menandai {D.n}{b === kb ? ' pada tanggal yang sama' : ''}.</T>}</View>
          {R.envs.map(e => <View key={e.id} style={{ gap: 6 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T w={6}>{e.n}</T><T w={6}>{rp(e.pakai)}</T></View><View style={{ height: 18, borderRadius: 4, backgroundColor: C.lembut }}><View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(e.pakai / skala) * 100}%`, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: (C.env[e.w] || C.env.jingga)[1] }} />{D.perL[e.id] > 0 && <View style={{ position: 'absolute', left: `${(D.perL[e.id] / skala) * 100}%`, top: -4, bottom: -4, width: 3, marginLeft: -3, borderRadius: 2, backgroundColor: C.tinta }} />}</View><T s={14} k>{D.ada ? `${D.n} ${rp(D.perL[e.id] || 0)}` : `dari jatah ${rp(e.jatah)}`}</T></View>)}</Muncul>
        {besar.length > 0 && <Rise d={200} style={{ gap: 6 }}><Sub>Paling besar</Sub><Kartu>{besar.map((x, i) => <View key={x.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 12, borderBottomWidth: i < besar.length - 1 ? 1 : 0, borderBottomColor: C.garis }}><T w={6} numberOfLines={1} style={{ flex: 1 }}>{x.n}</T><T w={7}>{angka(x.j)}</T></View>)}</Kartu></Rise>}
        <View style={{ gap: 10 }}>{peran === 'semua' && habis && !R.tutup && R.jatah > 0 && <Tombol t={`Tutup ${namaBulan(b)}`} onPress={() => buka('tutup', { b })} />}{peran === 'semua' && R.tutup && <T k>{namaBulan(b)} sudah ditutup. <T w={6} c={C.aksi} accessibilityRole="button" onPress={() => A.bukaLagi(b)}>Buka lagi</T></T>}<Tombol j="lembut" t="Unduh sebagai Excel" ikon="unduh" onPress={A.excel} /></View></>
    </Dua></Gulir>
  );
}
