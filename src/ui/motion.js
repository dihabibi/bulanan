// Gerakan untuk Android dan iPhone (Reanimated). Bentuknya sama dengan motion.web.js.
import { createContext, forwardRef, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { cfg, wait } from './cfg';

export const LeaveCtx = createContext(false);
const E = { out: Easing.bezier(0.22, 1, 0.36, 1), io: Easing.bezier(0.65, 0, 0.2, 1), in: Easing.bezier(0.4, 0, 0.9, 0.5) }, N = ReduceMotion.Never;
const go = (v, ms, d = 0, e = 'out') => withDelay(d * cfg.k, withTiming(v, { duration: Math.max(1, ms * cfg.k), easing: E[e], reduceMotion: N }), N);

export function Rise({ d = 0, y = 24, x = 0, ms = 650, style, children, ...p }) {
  const leaving = useContext(LeaveCtx), v = useSharedValue(leaving ? 1 : 0), o = useSharedValue(0);
  useEffect(() => { if (leaving) o.value = go(1, 140, 0, 'in'); else { o.value = 0; v.value = 0; v.value = go(1, ms * 0.55, Math.min(d, 400) * 0.45); } }, [leaving]);
  const a = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value * 1.4) * (1 - o.value), transform: [{ translateX: x * (1 - v.value) + (x ? x * 0.4 * o.value : 0) }, { translateY: y * (1 - v.value) - (x ? 0 : 14 * o.value) }] }));
  return <Animated.View {...p} style={[style, a]}>{children}</Animated.View>;
}
export function Slide({ axis = 'y', d = 0, ms = 340, style, children, ...p }) {
  const w = useWindowDimensions(), far = axis === 'x' ? w.width : w.height, leaving = useContext(LeaveCtx), v = useSharedValue(0);
  useEffect(() => { v.value = leaving ? go(0, 260, 0, 'io') : go(1, ms, d); }, [leaving]);
  const a = useAnimatedStyle(() => ({ transform: [axis === 'x' ? { translateX: far * (1 - v.value) } : { translateY: far * (1 - v.value) }] }), [axis, far]);
  return <Animated.View {...p} style={[style, a]}>{children}</Animated.View>;
}
export function Pudar({ style, children }) { const leaving = useContext(LeaveCtx), v = useSharedValue(0); useEffect(() => { v.value = go(leaving ? 0 : 1, 240); }, [leaving]); const a = useAnimatedStyle(() => ({ opacity: v.value })); return <Animated.View style={[style, a]}>{children}</Animated.View>; }
export function Turun({ f, jarak, d = 0, style, children }) { const v = useSharedValue(cfg.k ? 0 : f); useEffect(() => { v.value = f > v.value ? bounce(f, d) : go(f, 620, d); }, [f]); const a = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - v.value) * jarak }] }), [jarak]); return <Animated.View style={[style, a]}>{children}</Animated.View>; }
export function Lintas({ jalan, ms, d = 0, style, children }) {
  const p = useRef(Array.from({ length: 25 }, (_, i) => jalan(i / 24))).current, v = useSharedValue(0); useEffect(() => { v.value = go(1, ms, d, 'io'); }, []);
  const a = useAnimatedStyle(() => { const q = v.value * 24, i = Math.min(23, Math.floor(q)), k = q - i, A = p[i], B = p[i + 1], m = n => A[n] + (B[n] - A[n]) * k; return { opacity: v.value === 0 ? 0 : m('o'), transform: [{ translateX: m('x') }, { translateY: m('y') }, { rotate: m('r') + 'deg' }, { scale: m('s') }] }; });
  return <Animated.View pointerEvents="none" style={[style, a]}>{children}</Animated.View>;
}
export function Reveal({ origin, size, color, closing, children, z }) {
  const o = origin || { x: size.w / 2, y: size.h }, v = useSharedValue(0); useEffect(() => { v.value = closing ? go(0, 220, 0, 'in') : go(1, 320); }, [closing]);
  const a = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value * 1.8), transform: [{ scale: 0.86 + 0.14 * v.value }] }));
  return <LeaveCtx.Provider value={!!closing}><Animated.View pointerEvents={closing ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: color, zIndex: z, transformOrigin: [o.x, o.y, 0] }, a]}>{children}</Animated.View></LeaveCtx.Provider>;
}
export function Page({ on, side, vertical, children }) {
  const v = useSharedValue(on ? 1 : 0), s = useSharedValue(0), first = useRef(true), from = useRef(side || 1), [show, setShow] = useState(on); if (!on) from.current = side;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (on) { setShow(true); v.value = 0; s.value = from.current * 28; v.value = go(1, 220, 30); s.value = go(0, 240, 30); return; }
    v.value = go(0, 90, 0, 'in'); const t = wait(110, () => setShow(false)); return () => clearTimeout(t);
  }, [on]);
  const a = useAnimatedStyle(() => ({ opacity: v.value, transform: [vertical ? { translateY: s.value } : { translateX: s.value }] }), [vertical]);
  return <LeaveCtx.Provider value={!on}><Animated.View pointerEvents={on ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, a, !show && !on && { display: 'none' }]}>{children}</Animated.View></LeaveCtx.Provider>;
}
const bounce = (v, d = 0, damping = 17, stiffness = 170) => withDelay(d * cfg.k, cfg.k ? withSpring(v, { damping: damping / cfg.k, stiffness: stiffness / (cfg.k * cfg.k), mass: 1, reduceMotion: N }) : withTiming(v, { duration: 1 }), N);
export function Depth({ on, style, children, ...p }) { const v = useSharedValue(0); useEffect(() => { v.value = go(on ? 1 : 0, 300, 0, on ? 'io' : 'out'); }, [on]); const a = useAnimatedStyle(() => ({ opacity: 1 - 0.45 * v.value, transform: [{ scale: 1 - 0.06 * v.value }] })); return <Animated.View {...p} style={[style, a]}>{children}</Animated.View>; }
export function Grow({ at = 'center', d = 0, from = 0.6, style, children, ...p }) { const leaving = useContext(LeaveCtx), v = useSharedValue(0); useEffect(() => { v.value = leaving ? go(0, 170, 0, 'in') : bounce(1, d, 15, 320); }, [leaving]); const a = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value * 1.5), transform: [{ scale: from + (1 - from) * v.value }] })); return <Animated.View {...p} style={[style, { transformOrigin: at }, a]}>{children}</Animated.View>; }
export function Beat({ n = 3, style, children }) { const v = useSharedValue(1); useEffect(() => { if (cfg.k) v.value = withDelay(900, withRepeat(withSequence(withTiming(1.55, { duration: 375 }), withTiming(1, { duration: 1125 })), n), N); }, []); const a = useAnimatedStyle(() => ({ transform: [{ scale: v.value }] })); return <Animated.View style={[style, a]}>{children}</Animated.View>; }
export const Press = forwardRef(function Press({ style, outer, scale = 0.95, children, onPressIn, onPressOut, ...p }, ref) {
  const v = useSharedValue(1), a = useAnimatedStyle(() => ({ transform: [{ scale: v.value }] }));
  return <Pressable ref={ref} accessibilityRole="button" {...p} style={outer} onPressIn={e => { v.value = go(scale, 120); onPressIn && onPressIn(e); }} onPressOut={e => { v.value = go(1, 420); onPressOut && onPressOut(e); }}><Animated.View style={[style, a]}>{children}</Animated.View></Pressable>;
});
