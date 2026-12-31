import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, ReduceMotion } from 'react-native-reanimated';
import { baca } from '../data/catat.js';
import { MASUK, rp } from '../data/uang.js';
import { bisaSuara, dengarkan } from '../alat/suara';
import { useStore } from '../store';
import { IO, PALET } from '../theme';
import { Beat, Dua, Gulir, Ikon, Judul, Mini, Rise, T, Tombol, useApl } from '../ui/kit';
import { cfg } from '../ui/cfg';

const LATAR = '#2B4684', P = '#FFFFFF', A = PALET.laut;
function Batang({ i, on }) { const v = useSharedValue(0.25), t = 14 + 54 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)); useEffect(() => { v.value = on && cfg.k ? withDelay((i * 137) % 700, withRepeat(withTiming(1, { duration: 520 + ((i * 53) % 260), easing: IO, reduceMotion: ReduceMotion.Never }), -1, true)) : withTiming(0.25, { duration: 300 }); }, [on]); const a = useAnimatedStyle(() => ({ transform: [{ scaleY: v.value }] })); return <Animated.View style={[{ width: 6, height: t, borderRadius: 3, backgroundColor: P }, a]} />; }
export default function Suara() {
  const { st } = useStore(), { kini, tutup, setDraf } = useApl(), [teks, setTeks] = useState(''), [on, setOn] = useState(bisaSuara), [salah, setSalah] = useState(bisaSuara ? '' : 'Browser ini belum bisa mendengar. Buka Bulanan di Chrome atau Safari, atau pakai tombol mikrofon di keyboard HP.'), alat = useRef(null), l = useMemo(() => baca(st, teks, kini), [teks, st, kini]);
  const mulai = () => { setSalah(''); setTeks(''); setOn(true); alat.current = dengarkan({ onTeks: setTeks, onSelesai: () => setOn(false), onGagal: m => { setOn(false); setSalah(m); } }); };
  useEffect(() => { if (bisaSuara) mulai(); return () => alat.current && alat.current.stop(); }, []);
  const selesai = () => { alat.current && alat.current.stop(); if (teks.trim()) setDraf({ t: teks, c: 'suara' }); tutup(); };
  return (
    <View style={{ flex: 1, backgroundColor: LATAR }}><Gulir>
      <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }}>{on ? <Beat n={60} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#FFB6A3' }} /> : <Ikon n="mik" s={20} c={P} />}<T w={6} s={17} c={P} aria-live="polite">{on ? 'Mendengarkan' : salah ? 'Belum bisa mendengar' : 'Selesai mendengar'}</T></View>
      <View style={{ flex: 1 }}><Dua><Judul w={6} lh={1.2} c={P}>{salah || teks || 'Sebutkan belanjaannya, misalnya “popok enam puluh delapan ribu, terus parkir lima ribu”'}</Judul><View style={{ gap: 8 }}>{l.map((x, i) => { const e = st.env[x.e]; return <Rise key={x.k + i} y={18} ms={440} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 3, backgroundColor: P }}>{x.e === MASUK ? <Ikon n="simpan" c={A.at} /> : <Mini w={e ? e.w : 'jingga'} />}<T w={6} c={A.at} style={{ flex: 1 }}>{x.n}</T><T w={7} c={A.at}>{rp(x.j)}</T></Rise>; })}</View></Dua></View>
      <View style={{ alignItems: 'center', gap: 24 }}><View aria-hidden style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 72 }}>{Array.from({ length: 25 }, (_, i) => <Batang key={i} i={i} on={on} />)}</View>
        <View style={{ flexDirection: 'row', gap: 12, width: '100%', maxWidth: 520 }}><Tombol t="Batal" latar="rgba(255,255,255,0.16)" warna={P} outer={{ flex: 1 }} onPress={() => tutup()} />{!on && !teks && bisaSuara ? <Tombol t="Ulangi" latar={P} warna={A.at} outer={{ flex: 2 }} onPress={mulai} /> : <Tombol t={teks ? 'Selesai bicara' : 'Tutup'} latar={P} warna={A.at} outer={{ flex: 2 }} onPress={selesai} />}</View></View>
    </Gulir></View>
  );
}
