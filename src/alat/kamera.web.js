// Kamera di browser. Kalau izinnya ditolak atau tidak ada kamera, dipakai kamera bawaan HP lewat pemilih berkas.
import { createElement, forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
export const adaKamera = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
export const Kamera = forwardRef(function Kamera({ onSiap, onGagal, beku }, ref) {
  const v = useRef(null), s = useRef(null), lampu = useRef(false);
  useEffect(() => {
    let hidup = true; const mulai = async () => {
      try {
        const m = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } }); if (!hidup) return m.getTracks().forEach(t => t.stop());
        s.current = m; v.current.srcObject = m; await v.current.play().catch(() => {}); const t = m.getVideoTracks()[0], c = t.getCapabilities ? t.getCapabilities() : {}; if (hidup) onSiap({ lampu: !!c.torch });
      } catch (e) { if (hidup) onGagal(/denied|NotAllowed/i.test(e.name + e.message) ? 'izin' : 'lain'); }
    }; mulai(); return () => { hidup = false; if (s.current) s.current.getTracks().forEach(t => t.stop()); };
  }, []);
  useEffect(() => { if (v.current && beku) v.current.pause(); else if (v.current && s.current) v.current.play().catch(() => {}); }, [beku]);
  useImperativeHandle(ref, () => ({
    ambil() { const e = v.current; if (!e || !e.videoWidth) return null; const c = document.createElement('canvas'); c.width = e.videoWidth; c.height = e.videoHeight; c.getContext('2d').drawImage(e, 0, 0); return c; },
    async lampu() { const t = s.current && s.current.getVideoTracks()[0]; if (!t) return false; lampu.current = !lampu.current; try { await t.applyConstraints({ advanced: [{ torch: lampu.current }] }); } catch { lampu.current = false; } return lampu.current; },
  }), []);
  return createElement('video', { ref: v, playsInline: true, muted: true, autoPlay: true, 'aria-label': 'Tampilan kamera', style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' } });
});
export const pilihFoto = kamera => new Promise(y => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (kamera) i.capture = 'environment'; i.style.display = 'none'; let selesai = false; const beres = f => { if (selesai) return; selesai = true; i.remove(); y(f); };
  i.onchange = () => beres(i.files[0] || null); i.oncancel = () => beres(null); document.body.appendChild(i); i.click();
});
