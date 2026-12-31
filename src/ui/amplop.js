// Amplop: kertas di dalamnya turun mengikuti sisa uang. Tiga lapis: bagian dalam, kertas, lalu saku depan yang menutupinya.
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { useC } from '../theme';
import { ke, pegas, T, Hitung, useWarna } from './kit';
import { cfg } from './cfg';

const GIGI = 'M16 22' + 'l4 -5l4 5'.repeat(17), SAKU = 'M0 73Q0 62 10 66L78 92Q84 94 90 92L158 66Q168 62 168 73V156Q168 172 152 172H16Q0 172 0 156Z', penuh = { position: 'absolute', left: 0, top: 0 };
// f: seberapa penuh, 0 sampai 1. lebar: dalam piksel. Tingginya mengikuti.
export function Amplop({ w, f = 1, lebar, d = 0, children }) {
  const C = useC(), [a, b] = useWarna(w), k = lebar / 168, h = 172 * k, v = useSharedValue(cfg.k ? 0 : f), isi = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - v.value) * 74 * k }] }), [k]);
  useEffect(() => { const t = setTimeout(() => { v.value = f > v.value ? pegas(f, 15, 120) : ke(f, 900); }, d * cfg.k); return () => clearTimeout(t); }, [f]);
  return <View style={{ width: lebar, height: h, overflow: 'hidden' }}>
    <Svg width={lebar} height={h} viewBox="0 0 168 172" style={penuh} aria-hidden><Path d="M4 68L73 13Q84 4 95 13L164 68Z" fill={b} /><Rect y="62" width="168" height="106" rx="14" fill={b} /></Svg>
    <Animated.View style={[penuh, isi]}><Svg width={lebar} height={h} viewBox="0 0 168 172" aria-hidden><Path d={GIGI + 'V160H16Z'} fill={C.slip} /><Path d="M28 36H140M28 49H140M28 62H140M28 75H104" stroke={C.slipG} strokeWidth="2" strokeLinecap="round" /></Svg></Animated.View>
    <Svg width={lebar} height={h} viewBox="0 0 168 172" style={penuh} aria-hidden><Path d={SAKU} fill={a} /></Svg>
    {children && <View style={{ position: 'absolute', left: lebar * 0.08, right: lebar * 0.03, bottom: h * 0.065 }}>{children}</View>}
  </View>;
}
export function IsiAmplop({ e, lebar, n }) { // tulisan di saku depan
  const C = useC(), s = Math.max(15, Math.min(26, lebar * 0.118)), k = lebar < 126 ? 12.5 : 13;
  return <><T w={6} s={15} lh={1.25} c={C.at} numberOfLines={1}>{e.n}</T><Hitung n={Math.abs(n ?? e.sisa)} awalan={e.lewat ? 'Lewat ' : ''} w={7} s={e.lewat ? s * 0.88 : s} lh={1.14} c={C.at} numberOfLines={1} /><T s={k} lh={1.3} c={C.at} numberOfLines={1}>{e.simpan ? 'target ' : 'dari '}Rp{Math.round(e.jatah).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}</T></>;
}
export const Tertutup = ({ w, lebar }) => { const [a, b] = useWarna(w); return <Svg width={lebar} height={(lebar * 116) / 168} viewBox="0 0 168 116" aria-hidden><Rect width="168" height="116" rx="14" fill={a} /><Path d="M2 8Q6 0 16 0H152Q162 0 166 8L94 66Q84 74 74 66Z" fill={b} /></Svg>; };
// Kertas dengan tepi atas bergerigi seperti sobekan struk
export function Sobek({ lebar, warna, tinggi = 11 }) { const n = Math.max(6, Math.round(lebar / 20)), s = lebar / n; return <Svg width={lebar} height={tinggi} style={{ display: 'block', marginBottom: -1 }} aria-hidden><Path d={`M0 ${tinggi}` + Array.from({ length: n }, (_, i) => `L${((i + 0.5) * s).toFixed(1)} 0L${((i + 1) * s).toFixed(1)} ${tinggi}`).join('') + 'Z'} fill={warna} /></Svg>; }
