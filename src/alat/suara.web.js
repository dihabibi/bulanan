// Ucapan menjadi tulisan memakai pengenal suara bawaan browser (Chrome, Edge, Safari, Samsung Internet). Firefox belum punya.
const R = window.SpeechRecognition || window.webkitSpeechRecognition;
export const bisaSuara = !!R;
export function dengarkan({ onTeks, onSelesai, onGagal }) {
  let r, pasti = '', hidup = true, kosong = 0; const mulai = () => {
    r = new R(); r.lang = 'id-ID'; r.interimResults = true; r.continuous = true; let sesi = '';
    r.onresult = e => { sesi = ''; let sela = ''; for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) sesi += (sesi ? ' ' : '') + t.trim(); else sela += t; } kosong = 0; onTeks((pasti + ' ' + sesi + ' ' + sela).replace(/\s+/g, ' ').trim()); };
    r.onerror = e => { if (e.error === 'no-speech' || e.error === 'aborted') return; hidup = false; onGagal(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Izin mikrofon ditolak. Nyalakan lagi di pengaturan browser.' : e.error === 'network' ? 'Pengenal suara butuh internet. Coba lagi, atau ketik saja.' : e.error === 'language-not-supported' ? 'Browser ini belum mengenal suara Bahasa Indonesia.' : 'Suaranya belum bisa didengar. Coba lagi, atau ketik saja.'); };
    r.onend = () => { pasti = (pasti + ' ' + sesi).trim(); if (hidup && kosong++ < 4) { try { mulai(); } catch { onSelesai(); } } else if (hidup) { hidup = false; onSelesai(); } }; // Safari berhenti sendiri setiap jeda
    r.start();
  }; try { mulai(); } catch { onGagal('Suaranya belum bisa didengar. Coba lagi, atau ketik saja.'); }
  return { stop() { hidup = false; try { r.stop(); } catch {} } };
}
