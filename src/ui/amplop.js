// Amplop: kertas di dalamnya turun mengikuti sisa uang. Tiga lapis: bagian dalam, kertas, lalu saku depan yang menutupinya.
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useC } from '../theme';
import { Hitung, Ikon, T, Turun, useWarna } from './kit';

const GIGI = 'M16 22' + 'l4 -5l4 5'.repeat(17), SAKU = 'M0 73Q0 62 10 66L78 92Q84 94 90 92L158 66Q168 62 168 73V156Q168 172 152 172H16Q0 172 0 156Z', penuh = { position: 'absolute', left: 0, top: 0 };
// f: seberapa penuh, 0 sampai 1. lebar: dalam piksel. Tingginya mengikuti.
export function Amplop({ w, f = 1, lebar, d = 0, children }) {
  const C = useC(), [a, b] = useWarna(w), k = lebar / 168, h = 172 * k;
  return <View style={{ width: lebar, height: h, overflow: 'hidden' }}>
    <Svg width={lebar} height={h} viewBox="0 0 168 172" style={penuh} aria-hidden><Path d="M4 68L73 13Q84 4 95 13L164 68Z" fill={b} /><Rect y="62" width="168" height="106" rx="14" fill={b} /></Svg>
    <Turun f={f} jarak={74 * k} d={d} style={penuh}><Svg width={lebar} height={h} viewBox="0 0 168 172" aria-hidden><Path d={GIGI + 'V160H16Z'} fill={C.slip} /><Path d="M28 36H140M28 49H140M28 62H140M28 75H104" stroke={C.slipG} strokeWidth="2" strokeLinecap="round" /></Svg></Turun>
    <Svg width={lebar} height={h} viewBox="0 0 168 172" style={penuh} aria-hidden><Path d={SAKU} fill={a} /></Svg>
    {children && <View style={{ position: 'absolute', left: lebar * 0.08, right: lebar * 0.03, bottom: h * 0.065 }}>{children}</View>}
  </View>;
}
// Tempat amplop baru: bentuknya sama, tapi hanya garis putus-putus
export function Kosong({ lebar }) {
  const C = useC(), h = (172 * lebar) / 168;
  return <View style={{ width: lebar, height: h, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: h * 0.16, gap: 2 }}><Svg width={lebar} height={h} viewBox="0 0 168 172" style={penuh} aria-hidden><Path d="M2 73Q2 64 11 67.500L78 94Q84 96 90 94L157 67.500Q166 64 166 73V156Q166 170 152 170H16Q2 170 2 156Z" fill="none" stroke={C.pudar} strokeOpacity="0.55" strokeWidth="2" strokeDasharray="7 6" strokeLinecap="round" /></Svg><Ikon n="tambah" s={22} c={C.pudar} /><T w={6} s={15} k lh={1.25}>Tambah amplop</T></View>;
}
export function IsiAmplop({ e, lebar, n }) { // tulisan di saku depan
  const C = useC(), s = Math.max(15, Math.min(26, lebar * 0.118)), k = lebar < 126 ? 12.5 : 13;
  return <><T w={6} s={15} lh={1.25} c={C.at} numberOfLines={1}>{e.n}</T><Hitung n={Math.abs(n ?? e.sisa)} awalan={e.lewat ? 'Lewat ' : ''} w={7} s={e.lewat ? s * 0.88 : s} lh={1.14} c={C.at} numberOfLines={1} /><T s={k} lh={1.3} c={C.at} numberOfLines={1}>dari Rp{Math.round(e.jatah).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}</T></>;
}
export const Tertutup = ({ w, lebar }) => { const [a, b] = useWarna(w); return <Svg width={lebar} height={(lebar * 116) / 168} viewBox="0 0 168 116" aria-hidden><Rect width="168" height="116" rx="14" fill={a} /><Path d="M2 8Q6 0 16 0H152Q162 0 166 8L94 66Q84 74 74 66Z" fill={b} /></Svg>; };
// Kertas dengan tepi atas bergerigi seperti sobekan struk
export function Sobek({ lebar, warna, tinggi = 11 }) { const n = Math.max(6, Math.round(lebar / 20)), s = lebar / n; return <Svg width={lebar} height={tinggi} style={{ display: 'block', marginBottom: -1 }} aria-hidden><Path d={`M0 ${tinggi}` + Array.from({ length: n }, (_, i) => `L${((i + 0.5) * s).toFixed(1)} 0L${((i + 1) * s).toFixed(1)} ${tinggi}`).join('') + 'Z'} fill={warna} /></Svg>; }
