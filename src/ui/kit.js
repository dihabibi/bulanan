import { createContext, forwardRef, memo, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { angka } from '../data/uang.js';
import { OUT, useC } from '../theme';
import { cfg, toLocal, wait } from './cfg';
import { LeaveCtx, Press, Pudar, Rise, Slide } from './motion';
export { Beat, Depth, Grow, LeaveCtx, Lintas, Page, Press, Reveal, Rise, Slide, Turun } from './motion';

export const web = Platform.OS === 'web', CLIP = web ? 'clip' : 'hidden';
const RM = { reduceMotion: ReduceMotion.Never }; // kecepatannya sudah diatur lewat cfg.k
export const ke = (v, ms = 600, e = OUT) => withTiming(v, { duration: Math.max(1, ms * cfg.k), easing: e, ...RM });
export const pegas = (v, damping = 19, stiffness = 210) => (cfg.k ? withSpring(v, { damping: damping / cfg.k, stiffness: stiffness / (cfg.k * cfg.k), mass: 1, ...RM }) : withTiming(v, { duration: 1, ...RM }));

/* ---------- Ukuran layar ---------- */
// w, h: seluruh layar. rel: menu di samping (tablet, HP miring). pendek: HP miring. iw: lebar isi. dua: cukup untuk dua kolom.
export const Layar = createContext({ w: 390, h: 844, rel: false, relW: 0, pendek: false, iw: 390, dua: false, pad: 20 });
export const hitungLayar = (w, h, tanpaRel) => { const rel = w >= 600, pendek = h <= 480, relW = rel ? (pendek ? 76 : 92) : 0, iw = w - (tanpaRel ? 0 : relW); return { w, h, rel, relW, pendek, iw, dua: iw >= 760, lebar: iw >= 960 && h >= 560, pad: iw >= 500 ? (pendek ? 24 : 32) : 20, ada: w > 0 }; };
export const useLayar = () => useContext(Layar);
// Fungsi milik aplikasi yang dipakai semua layar: buka halaman, pesan singkat, bulan yang sedang dilihat. Diisi App.js.
export const Apl = createContext(null), useApl = () => useContext(Apl);

/* ---------- Teks ---------- */
const JU = { 4: 'G4', 5: 'G5', 6: 'G6', 7: 'G7' };
const gayaT = ({ s = 16, w = 4, c, k, lh, style, ...p }) => { const C = useC(); return { ...p, style: [{ fontFamily: JU[w], fontSize: s, lineHeight: Math.round(s * (lh || (s >= 26 ? 1.1 : s >= 19 ? 1.22 : 1.4))), color: c || (k ? C.pudar : C.tinta), letterSpacing: s >= 26 ? -0.015 * s : 0 }, web && s >= 26 && { textWrap: 'balance' }, style] }; };
export const T = p => <Text {...gayaT(p)} />;
export const Judul = ({ children, s, ...p }) => { const L = useLayar(); return <T accessibilityRole="header" aria-level={1} w={7} s={s || Math.max(28, Math.min(L.pendek ? 30 : 38, L.iw * 0.076))} {...p}>{children}</T>; };
export const Sub = p => <T accessibilityRole="header" aria-level={2} w={7} s={18} {...p} />;
// Angka uang yang berputar ke nilai barunya.
export const Hitung = web ? function Hitung({ n, awalan = '', ...p }) { // di web tulisannya diganti langsung, tanpa menggambar ulang layar tiap langkah
  const r = useRef(null), dari = useRef(n), tulis = v => awalan + (v < 0 ? '-' : '') + 'Rp' + angka(v);
  useLayoutEffect(() => {
    if (dari.current === n) return; const a = dari.current, ms = 420 * cfg.k; dari.current = n; const el = r.current && r.current.firstChild; if (!ms || !el || el.nodeType !== 3) return;
    let id; const t0 = performance.now(), jalan = () => { const x = Math.min(1, (performance.now() - t0) / ms); el.nodeValue = tulis(x === 1 ? n : Math.round(a + (n - a) * (1 - (1 - x) ** 3))); if (x < 1) id = requestAnimationFrame(jalan); }; jalan(); return () => { cancelAnimationFrame(id); el.nodeValue = tulis(n); };
  }, [n]);
  return <Text ref={r} {...gayaT(p)}>{tulis(n)}</Text>;
} : function Hitung({ n, awalan = '', ...p }) {
  const [v, setV] = useState(n), dari = useRef(n), id = useRef(0);
  useEffect(() => { if (dari.current === n) return; const a = dari.current, t0 = Date.now(), ms = 420 * cfg.k; dari.current = n; if (!ms) return setV(n); const jalan = () => { const x = Math.min(1, (Date.now() - t0) / ms), y = 1 - (1 - x) ** 3; setV(x === 1 ? n : Math.round(a + (n - a) * y)); if (x < 1) id.current = requestAnimationFrame(jalan); }; jalan(); return () => cancelAnimationFrame(id.current); }, [n]);
  return <T {...p}>{awalan}{v < 0 ? '-' : ''}Rp{angka(v)}</T>;
};

/* ---------- Ikon ---------- */
const P = {
  amplop: ['M3.5 7.5 12 14l8.5-6.500'], riwayat: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M9.500 8h5M9.500 12h5'], rekap: ['M4 20h16M7 16v-4M12 16V5M17 16V9'], lainnya: [], kamera: ['M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z'],
  mik: ['M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z', 'M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3'], kiri: ['M15 5l-7 7 7 7'], kanan: ['M9 5l7 7-7 7'], bawah: ['M6 9l6 6 6-6'], tutup: ['M6 6l12 12M18 6L6 18'], cek: ['M5 12.500l4.500 4.500L19 7.500'], tambah: ['M12 5v14M5 12h14'], kurang: ['M5 12h14'], cari: ['M16 16l4.500 4.500'],
  orang: ['M2.500 20c.6-4 3-6 6.500-6s5.900 2 6.500 6', 'M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.600 3.500 5.500'], ceklis: ['M3.500 6.500l2 2L9.500 4.500', 'M12.500 6.500H20.500', 'M3.500 16.500l2 2L9.500 14.500', 'M12.500 16.500H20.500'], kalender: ['M6.500 5h11A2.500 2.500 0 0 1 20 7.500v10a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 17.500v-10A2.500 2.500 0 0 1 6.500 5z', 'M4 10h16M8.500 3v4M15.500 3v4'], gembok: ['M7.500 11h9a2.500 2.500 0 0 1 2.500 2.500v4a2.500 2.500 0 0 1-2.500 2.500h-9A2.500 2.500 0 0 1 5 17.500v-4A2.500 2.500 0 0 1 7.500 11z', 'M8 11V8a4 4 0 0 1 8 0v3'],
  lonceng: ['M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 21h4'], warna: ['M12 3.500c4 4 6 6.800 6 9.500a6 6 0 0 1-12 0c0-2.700 2-5.500 6-9.500z'], unduh: ['M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14'], simpan: ['M4 12c0-3.500 3.500-6 8-6s8 2.500 8 6-1.500 4.500-3 5.500V20h-3v-1.500h-4V20H7v-2.500c-1.800-1-3-3-3-5.500zM15.500 11v.01M9 9.500c1.500-.6 3-.6 4.500-.3'], gambar: ['M6.500 5h11A2.500 2.500 0 0 1 20 7.500v9a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 16.500v-9A2.500 2.500 0 0 1 6.500 5z', 'M4.500 16.500l4.500-4.500 3.500 3.500 2.500-2 4.500 4'],
  kilat: ['M13 3L6 13.500h5L10.500 21 18 10.500h-5z'], akun: ['M5 20c.6-3.800 3.200-6 7-6s6.400 2.200 7 6'], hapus: ['M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13'], lagi: ['M19 12a7 7 0 1 1-2.200-5.100M17 3v4h-4'],
};
const BULAT = { kamera: [12, 13, 3.5], cari: [11, 11, 6.5], orang: [9, 8, 3.5], gambar: [15.5, 9, 1.3], akun: [12, 8, 3.8] }, KOTAK = { amplop: [[3, 6, 18, 13, 2.5]], lainnya: [[4, 4], [13.5, 4], [4, 13.5], [13.5, 13.5]].map(a => [...a, 6.5, 6.5, 1.8]) };
export const Ikon = memo(function Ikon({ n, s = 24, c, w = 1.9 }) {
  const C = useC(), g = { stroke: c || C.tinta, strokeWidth: w, strokeLinecap: 'round', strokeLinejoin: 'round' };
  return <Svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden>{(KOTAK[n] || []).map((r, i) => <Rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} rx={r[4]} {...g} />)}{P[n].map(d => <Path key={d} d={d} {...g} />)}{BULAT[n] && <Circle cx={BULAT[n][0]} cy={BULAT[n][1]} r={BULAT[n][2]} {...g} />}</Svg>;
});
export const useWarna = w => { const C = useC(); return C.env[w] || C.env.jingga; };
export const Mini = memo(function Mini({ w, s = 32 }) { const [a, b] = useWarna(w); return <Svg width={s} height={(s * 28) / 36} viewBox="0 0 36 28" aria-hidden><Rect width="36" height="28" rx="5" fill={a} /><Path d="M2 4l14.200 11.200a3 3 0 0 0 3.600 0L34 4" stroke={b} strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>; });

/* ---------- Tombol ---------- */
// j: 'utama' | 'lembut' | 'polos' | 'awas'
export const Tombol = forwardRef(function Tombol({ t, j = 'utama', ikon, kecil, off, style, outer, warna, latar, ...p }, ref) {
  const C = useC(), bg = latar || { utama: C.aksi, lembut: C.lembut, awas: C.awasL }[j], fg = warna || { utama: C.aksiT, lembut: C.tinta, polos: C.tinta, awas: C.awas }[j];
  return <Press ref={ref} disabled={off} aria-disabled={off} {...p} outer={outer} style={[{ minHeight: kecil ? 46 : 56, borderRadius: kecil ? 13 : 16, paddingHorizontal: kecil ? 16 : 18, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: bg, opacity: off ? 0.45 : 1 }, style]}>{ikon && <Ikon n={ikon} s={20} c={fg} />}<T w={6} s={kecil ? 16 : 17} lh={1.25} c={fg} style={{ textAlign: 'center' }}>{t}</T></Press>;
});
export const IkonBtn = forwardRef(function IkonBtn({ n, l, c, s = 24, latar, style, children, ...p }, ref) { return <Press ref={ref} accessibilityLabel={l} hitSlop={4} {...p} style={[{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: latar }, style]}><Ikon n={n} c={c} s={s} />{children}</Press>; });
export const Kembali = p => { const { tutup } = useApl(); return <IkonBtn n="kiri" l="Kembali" s={26} onPress={() => tutup()} {...p} style={{ marginLeft: -10, marginBottom: -6 }} />; };
export const Kartu = ({ style, ...p }) => { const C = useC(); return <View {...p} style={[{ backgroundColor: C.kertas, borderRadius: 18, paddingHorizontal: 16 }, style]} />; };
export const Garis = () => { const C = useC(); return <View style={{ height: 1, backgroundColor: C.garis }} />; };

export function Seg({ items, v, onChange, label }) { // pilihan dengan latar yang bergeser
  const C = useC(), [r, setR] = useState({}), x = useSharedValue(-1), w = useSharedValue(0), kini = r[v];
  useEffect(() => { if (!kini) return; if (x.value < 0) { x.value = kini.x; w.value = kini.w; } else { x.value = pegas(kini.x); w.value = pegas(kini.w); } }, [kini?.x, kini?.w]); const a = useAnimatedStyle(() => ({ left: Math.max(0, x.value), width: w.value }));
  return <View role="radiogroup" aria-label={label} style={{ flexDirection: 'row', backgroundColor: C.lembut, borderRadius: 14, padding: 4 }}><Animated.View style={[{ position: 'absolute', top: 4, bottom: 4, borderRadius: 11, backgroundColor: C.tinta }, a]} />{items.map(([k, t]) => <Pressable key={k} role="radio" aria-checked={k === v} onLayout={e => { const { x: X, width: W } = e.nativeEvent.layout; setR(q => ({ ...q, [k]: { x: X, w: W } })); }} onPress={() => onChange(k)} style={{ flex: 1, minHeight: 44, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' }}><T w={6} s={16} lh={1.2} c={k === v ? C.bg : C.tinta} style={{ textAlign: 'center' }}>{t}</T></Pressable>)}</View>;
}
export function Saklar({ on, onChange, l }) {
  const C = useC(), v = useSharedValue(on ? 1 : 0); useEffect(() => { v.value = pegas(on ? 1 : 0, 16, 260); }, [on]); const k = useAnimatedStyle(() => ({ transform: [{ translateX: 20 * v.value }] })), o = useAnimatedStyle(() => ({ opacity: v.value }));
  return <Pressable role="switch" aria-checked={!!on} accessibilityLabel={l} onPress={() => onChange(!on)} style={{ width: 52, height: 44, justifyContent: 'center' }}><View style={{ width: 52, height: 32, borderRadius: 16, backgroundColor: C.garis, overflow: 'hidden' }}><Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.aksi }, o]} /><Animated.View style={[{ position: 'absolute', left: 3, top: 3, width: 26, height: 26, borderRadius: 13, backgroundColor: C.gelap ? '#EEF1FF' : '#FFFFFF' }, k]} /></View></Pressable>;
}
export function Pil({ t, on, latar, warna, garis, ...p }) { const C = useC(); return <Press aria-pressed={!!on} {...p} style={{ minHeight: 44, paddingHorizontal: 15, borderRadius: 12, borderWidth: 3, borderColor: garis ? (on ? C.tinta : 'transparent') : 'transparent', backgroundColor: latar || (on ? C.tinta : C.kertas), alignItems: 'center', justifyContent: 'center' }}><T w={6} lh={1.2} c={warna || (on ? C.bg : C.tinta)}>{t}</T></Press>; }
// Memilih amplop. envs: daftar amplop, v: yang terpilih.
export const PilihAmplop = ({ envs, v, onChange }) => { const C = useC(); return <View role="group" aria-label="Pilih amplop" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{envs.map(e => <Pil key={e.id} t={e.n} on={e.id === v} garis latar={(C.env[e.w] || C.env.jingga)[0]} warna={C.at} onPress={() => onChange(e.id)} />)}</View>; };

/* ---------- Isian ---------- */
export const polos = web ? { outlineStyle: 'none', outlineWidth: 0 } : null;
export const Isian = forwardRef(function Isian({ label, awalan, style, s = 18, ...p }, ref) {
  const C = useC(), [f, setF] = useState(false);
  return <View style={{ gap: 6 }}>{label && <T w={6}>{label}</T>}<View style={[{ minHeight: 56, borderRadius: 16, backgroundColor: C.kertas, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 2, borderColor: f ? C.aksi : 'transparent' }, style]}>{awalan && <T s={s} w={7}>{awalan}</T>}<TextInput ref={ref} accessibilityLabel={label} autoComplete="off" autoCorrect={false} placeholderTextColor={C.pudar} selectionColor={C.aksi} {...p} onFocus={e => { setF(true); p.onFocus && p.onFocus(e); }} onBlur={e => { setF(false); p.onBlur && p.onBlur(e); }} style={[{ flex: 1, minWidth: 0, height: 52, padding: 0, fontFamily: awalan ? 'G7' : 'G5', fontSize: s, color: C.tinta }, polos]} /></View></View>;
});
// Isian rupiah: titik ribuannya muncul sendiri.
export const IsianUang = forwardRef(function IsianUang({ v, onChange, ...p }, ref) { return <Isian ref={ref} awalan="Rp" s={24} inputMode="numeric" keyboardType="number-pad" value={v ? angka(v) : ''} placeholder="0" onChangeText={t => onChange(Math.min(1e12, parseInt(t.replace(/\D/g, ''), 10) || 0))} {...p} />; });
export const Stepper = ({ v, l, onMin, onPlus }) => { const C = useC(); return <View style={{ flexDirection: 'row', gap: 10 }}><IkonBtn n="kurang" s={20} l={`Kurangi ${l}`} latar={C.lembut} onPress={onMin} /><IkonBtn n="tambah" s={20} l={`Tambah ${l}`} latar={C.lembut} onPress={onPlus} /></View>; };

/* ---------- Halaman dan gulungan ---------- */
export function Gulir({ children, maks = 1120, gap, style, kaki, refG, ...p }) { const L = useLayar(); return <ScrollView ref={refG} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[{ width: '100%', maxWidth: L.dua ? maks : Math.min(maks, 640), alignSelf: 'center', paddingHorizontal: L.pad, paddingTop: L.pendek ? 12 : L.iw >= 500 ? 28 : 12, paddingBottom: (L.pendek ? 20 : 32) + (kaki || 0), gap: gap ?? (L.pendek ? 14 : L.iw >= 500 ? 26 : 20), flexGrow: 1 }, style]} {...p}>{children}</ScrollView>; }
export function Dua({ children, gap = 40, bagi = [1, 1], style }) { const L = useLayar(), [a, b] = children; return L.dua ? <View style={[{ flexDirection: 'row', gap, alignItems: 'flex-start' }, style]}><View style={{ flex: bagi[0], minWidth: 0, gap: 20 }}>{a}</View><View style={{ flex: bagi[1], minWidth: 0, gap: 16 }}>{b}</View></View> : <View style={{ gap: 20 }}><View style={{ gap: 20 }}>{a}</View><View style={{ gap: 16 }}>{b}</View></View>; }

/* ---------- Lembar bawah: untuk mengubah satu hal ---------- */
export function Lembar({ judul, children }) {
  const C = useC(), L = useLayar(), { tutup } = useApl();
  return <View style={StyleSheet.absoluteFill} role="dialog" aria-modal aria-label={judul}><Pudar style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,14,40,0.5)' }]}><Pressable accessibilityLabel="Tutup" onPress={() => tutup()} style={{ flex: 1, cursor: 'auto' }} /></Pudar><View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}><Slide style={{ width: '100%', maxWidth: 560, maxHeight: L.h - 12, backgroundColor: C.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden' }}><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 16, gap: 16 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Sub s={22} style={{ flex: 1 }}>{judul}</Sub><IkonBtn n="tutup" l="Tutup" onPress={() => tutup()} /></View>{children}</ScrollView></Slide></View></View>;
}

/* ---------- Pesan singkat ---------- */
export function Pesan({ m, bawah }) {
  const C = useC(), v = useSharedValue(0), [x, setX] = useState(null), jam = useRef();
  useEffect(() => { clearTimeout(jam.current); if (!m) { v.value = ke(0, 200); jam.current = setTimeout(() => setX(null), 210 * cfg.k); return; } setX(m); v.value = 0; v.value = pegas(1, 18, 220); jam.current = setTimeout(() => { v.value = ke(0, 280); wait(300, () => setX(q => (q === m ? null : q))); }, m.aksi ? 6500 : 3600); }, [m]);
  const a = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value), transform: [{ translateY: 26 * (1 - v.value) }] }));
  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 14, right: 14, bottom: bawah, alignItems: 'center', zIndex: 90 }}><Animated.View aria-live="polite" pointerEvents={x && x.aksi ? 'auto' : 'none'} style={[{ minHeight: 54, maxWidth: 480, borderRadius: 16, backgroundColor: C.tinta, paddingLeft: 18, paddingRight: x && x.aksi ? 6 : 18, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: 0 }, a]}><T w={6} c={C.bg} lh={1.3} style={{ flexShrink: 1, paddingVertical: 8 }}>{x ? x.t : ''}</T>{x && x.aksi && <Pressable role="button" onPress={() => { x.aksi.f(); v.value = ke(0, 200); setX(null); }} style={{ minHeight: 46, paddingHorizontal: 12, justifyContent: 'center' }}><T w={7} c={C.bg} style={{ textDecorationLine: 'underline' }}>{x.aksi.t}</T></Pressable>}</Animated.View></View>;
}
export const ukur = (ref, cb) => { const n = ref && (ref.current || ref); if (n && n.measureInWindow) n.measureInWindow((x, y, w, h) => { if (!w) return cb(null); const q = toLocal(x, y); cb({ x: q[0], y: q[1], w, h }); }); else cb(null); };
export const Muncul = ({ i = 0, children, ...p }) => <Rise d={i * 45} y={14} ms={520} {...p}>{children}</Rise>;
