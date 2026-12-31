// Gerakan untuk web, dijalankan browser (Web Animations) supaya tetap mulus saat halaman sedang dibuat.
import { createContext, forwardRef, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { cfg, wait } from './cfg';

export const LeaveCtx = createContext(false); // true = bagian ini sedang keluar
// Pegas: posisi tiap saat dari kekakuan (s) dan redaman (d), ditulis sebagai easing linear().
const canLinear = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timing-function', 'linear(0, 1)');
const spring = (s, d, back) => {
  if (!canLinear) return [back, 620];
  const w = Math.sqrt(s), z = d / (2 * w), a = z * w, T = 5.2 / a, f = t => { if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t); const q = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-a * t) * (Math.cos(q * t) + (a / q) * Math.sin(q * t)); };
  return ['linear(' + Array.from({ length: 33 }, (_, i) => (i === 32 ? 1 : f(T * i / 32).toFixed(4))).join(',') + ')', Math.round(T * 1000)];
};
const S = { soft: spring(150, 17, 'cubic-bezier(.22,1.2,.36,1)'), pop: spring(320, 15, 'cubic-bezier(.3,1.7,.5,1)'), firm: spring(170, 26, 'cubic-bezier(.22,1,.36,1)') };
const E = { linear: 'linear', out: 'cubic-bezier(.22,1,.36,1)', io: 'cubic-bezier(.65,0,.2,1)', in: 'cubic-bezier(.4,0,.9,.5)' };
export const play = (el, frames, ms, { d = 0, e = 'out', keep } = {}) => {
  if (!el || !el.animate) return null;
  // Gerakan pegas memakai lamanya sendiri; ms hanya untuk easing biasa
  const p = S[e], a = el.animate(frames, { duration: Math.max(1, (p ? p[1] : ms) * cfg.k), delay: d * cfg.k, easing: p ? p[0] : E[e], fill: 'both' });
  if (!keep) a.finished.then(() => a.cancel(), () => {});
  return a;
};
const shift = (x, y) => `translate(${x}px, ${y}px)`;

// Masuk naik satu per satu, keluar naik memudar.
export function Rise({ d = 0, y = 24, x = 0, ms = 650, style, children, ...p }) {
  const r = useRef(null), out = useRef(null), first = useRef(true), leaving = useContext(LeaveCtx);
  useLayoutEffect(() => {
    const el = r.current, was = first.current; first.current = false;
    if (leaving) {
      const end = { opacity: 0, transform: shift(x ? x * 0.4 : 0, x ? 0 : y < 0 ? y * 0.5 : -14) };
      out.current = play(el, was ? [{ opacity: 1, transform: 'none' }, end] : [end], 140, { e: 'in', keep: true });
    } else { if (out.current) { out.current.cancel(); out.current = null; } play(el, [{ opacity: 0, transform: shift(x, y * 0.6) }, { opacity: 1, transform: 'none' }], ms * 0.55, { d: Math.min(d, 400) * 0.45 }); }
  }, [leaving]);
  return <View {...p} ref={r} style={style}>{children}</View>;
}

// Lembar yang meluncur dari bawah (y) atau samping (x).
export function Slide({ axis = 'y', d = 0, ms = 340, style, children, ...p }) {
  const r = useRef(null), leaving = useContext(LeaveCtx), far = axis === 'x' ? 'translateX(102%)' : 'translateY(102%)';
  useLayoutEffect(() => { if (leaving) play(r.current, [{ transform: far }], 260, { e: 'io', keep: true }); else play(r.current, [{ transform: far }, { transform: 'none' }], ms, { d }); }, [leaving]);
  return <View {...p} ref={r} style={style}>{children}</View>;
}
// Latar gelap di belakang lembar.
export function Pudar({ style, children }) { const r = useRef(null), leaving = useContext(LeaveCtx); useLayoutEffect(() => { play(r.current, leaving ? [{ opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], 240, { keep: leaving }); }, [leaving]); return <View ref={r} style={style}>{children}</View>; }
// Turun sejauh (1 - f) x jarak. Dipakai kertas di dalam amplop.
export function Turun({ f, jarak, d = 0, style, children }) {
  const r = useRef(null), dulu = useRef(cfg.k ? 0 : f), y = v => `translateY(${((1 - v) * jarak).toFixed(2)}px)`;
  useLayoutEffect(() => { const a = dulu.current; dulu.current = f; if (a !== f) play(r.current, [{ transform: y(a) }, { transform: y(f) }], 620, { d, e: f > a ? 'soft' : 'out' }); }, [f]);
  return <View ref={r} style={[style, { transform: [{ translateY: (1 - f) * jarak }] }]}>{children}</View>;
}
// Mengikuti lintasan: jalan(t) memberi { o, x, y, r, s } untuk t dari 0 sampai 1.
export function Lintas({ jalan, ms, d = 0, style, children }) {
  const r = useRef(null); useLayoutEffect(() => { play(r.current, Array.from({ length: 25 }, (_, i) => { const t = i / 24, q = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, p = jalan(q); return { opacity: p.o, transform: `translate(${p.x}px, ${p.y}px) rotate(${p.r}deg) scale(${p.s})` }; }), ms, { d, e: 'linear', keep: true }); }, []);
  return <View ref={r} pointerEvents="none" style={[style, { opacity: 0 }]}>{children}</View>;
}

// Halaman yang membesar dari titik yang diketuk. Hanya transform dan opacity, supaya tetap mulus di HP lambat atau mode hemat daya.
// pointerEvents="none" di web tidak menahan anak yang box-none, jadi bagian yang sedang pergi dimatikan seluruhnya.
const useOff = (r, off) => useLayoutEffect(() => { if (r.current) r.current.inert = !!off; }, [off]);
export function Reveal({ origin, size, color, closing, children, z }) {
  const r = useRef(null), o = origin || { x: size.w / 2, y: size.h }; useOff(r, closing);
  useLayoutEffect(() => { play(r.current, closing ? [{ opacity: 0, transform: 'scale(.9)' }] : [{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, offset: 0.55 }, { opacity: 1, transform: 'none' }], closing ? 220 : 320, { e: closing ? 'in' : 'out', keep: closing }); }, [closing]);
  return <LeaveCtx.Provider value={!!closing}><View ref={r} pointerEvents={closing ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, { overflow: 'clip', backgroundColor: color, zIndex: z, transformOrigin: `${o.x}px ${o.y}px` }]}>{children}</View></LeaveCtx.Provider>;
}

// Halaman tab. side: posisinya terhadap tab yang aktif (-1 kiri, 1 kanan).
export function Page({ on, side, vertical, children }) {
  const r = useRef(null), first = useRef(true), from = useRef(side || 1), out = useRef(null), [show, setShow] = useState(on);
  if (!on) from.current = side; useOff(r, !on);
  const go = v => (vertical ? shift(0, v) : shift(v, 0));
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    if (on) { setShow(true); if (out.current) out.current.cancel(); play(r.current, [{ opacity: 0, transform: go(from.current * 28) }, { opacity: 1, transform: 'none' }], 240, { d: 30 }); return; }
    out.current = play(r.current, [{ opacity: 0 }], 90, { e: 'in', keep: true });
    const t = wait(110, () => setShow(false)); return () => clearTimeout(t);
  }, [on]);
  return <LeaveCtx.Provider value={!on}><View ref={r} pointerEvents={on ? 'auto' : 'none'} aria-hidden={!on} style={[StyleSheet.absoluteFill, !show && !on && { display: 'none' }]}>{children}</View></LeaveCtx.Provider>;
}

// Layar di belakang mundur sedikit saat ada halaman terbuka di atasnya.
export function Depth({ on, style, children, ...p }) {
  return <View {...p} style={[style, { transform: on ? 'scale(0.96)' : 'none', opacity: on ? 0.55 : 1, transitionProperty: 'transform, opacity', transitionDuration: `${(on ? 320 : 280) * cfg.k}ms`, transitionTimingFunction: on ? E.io : E.out }]}>{children}</View>;
}
// Membesar dari titik asalnya.
export function Grow({ at = 'center', d = 0, from = 0.6, style, children, ...p }) {
  const r = useRef(null), leaving = useContext(LeaveCtx);
  useLayoutEffect(() => { if (leaving) play(r.current, [{ opacity: 0, transform: `scale(${0.5 + from / 2})` }], 170, { e: 'in', keep: true }); else play(r.current, [{ opacity: 0, transform: `scale(${from})` }, { opacity: 1, transform: 'none' }], 500, { d, e: 'pop' }); }, [leaving]);
  return <View {...p} ref={r} style={[style, { transformOrigin: at }]}>{children}</View>;
}
// Gerakan kecil yang memanggil perhatian: denyut beberapa kali, atau goyang tiap beberapa detik.
export function Beat({ n = 3, style, children }) { const r = useRef(null); useEffect(() => { if (!cfg.k || !r.current || !r.current.animate) return; const a = r.current.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.55)', offset: 0.25 }, { transform: 'scale(1)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 1500, iterations: n, delay: 900, easing: 'ease-out' }); return () => a.cancel(); }, []); return <View ref={r} style={style}>{children}</View>; }
export const Press = forwardRef(function Press({ style, outer, scale = 0.95, children, onPressIn, onPressOut, ...p }, ref) {
  const r = useRef(null), set = (v, ms) => { const s = r.current && r.current.style, up = v === 1 && ms; if (s) { s.transition = `transform ${(up ? S.pop[1] : ms) * cfg.k}ms ${up ? S.pop[0] : E.out}`; s.transform = v === 1 ? '' : `scale(${v})`; } };
  useEffect(() => () => set(1, 0), []);
  return (
    <Pressable ref={ref} accessibilityRole="button" {...p} style={outer} onPressIn={e => { set(scale, 120); onPressIn && onPressIn(e); }} onPressOut={e => { set(1, 260); onPressOut && onPressOut(e); }}>
      <View ref={r} style={style}>{children}</View>
    </Pressable>
  );
});
