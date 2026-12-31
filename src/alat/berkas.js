// Menyimpan dan membuka berkas: Excel, cadangan, dan pengingat kalender.
import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
export async function simpanBerkas(nama, isi, tipe) {
  if (Platform.OS === 'web') { const u = URL.createObjectURL(new Blob([isi], { type: tipe })), a = document.createElement('a'); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return; }
  const { File, Paths } = require('expo-file-system'), Sharing = require('expo-sharing'), f = new File(Paths.cache, nama); if (f.exists) f.delete(); f.create(); await f.write(isi); await Sharing.shareAsync(f.uri, { mimeType: tipe });
}
export async function bukaBerkas() {
  const r = await DocumentPicker.getDocumentAsync({ type: Platform.OS === 'web' ? ['application/json', '.json', 'text/plain'] : '*/*', copyToCacheDirectory: true }); if (r.canceled || !r.assets || !r.assets[0]) return null;
  if (r.assets[0].file) return r.assets[0].file.text(); const { File } = require('expo-file-system'); return new File(r.assets[0].uri).text();
}
// Browser tidak bisa mengingatkan sendiri saat aplikasinya tertutup, jadi pengingatnya dititipkan ke kalender HP.
export const pengingat = (jam, menit) => { const p = n => String(n).padStart(2, '0'), t = new Date(), d = `${t.getFullYear()}${p(t.getMonth() + 1)}${p(t.getDate())}`; return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bulanan//ID', 'BEGIN:VEVENT', 'UID:catat-harian@bulanan', `DTSTAMP:${d}T000000Z`, `DTSTART:${d}T${p(jam)}${p(menit)}00`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'SUMMARY:Catat pengeluaran hari ini', 'DESCRIPTION:https://dihabibi.github.io/bulanan/', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Catat pengeluaran hari ini', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'); };
