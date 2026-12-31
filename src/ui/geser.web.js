import { createElement } from 'react';
import { useC } from '../theme';
export const Geser = ({ v, min = 0, max, step = 1, onChange, l }) => { const C = useC(); return createElement('input', { type: 'range', min, max, step, value: v, 'aria-label': l, onChange: e => onChange(+e.target.value), style: { width: '100%', height: 30, margin: 0, accentColor: C.aksi, touchAction: 'pan-y' } }); };
