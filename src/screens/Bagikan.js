import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Share, View } from 'react-native';
import { CEKLIS, MASUK, semuaEnv } from '../data/uang.js';
import { api, net, useNet } from '../cloud/online';
import { useStore } from '../store';
import { useC } from '../theme';
import { Sobek } from '../ui/amplop';
import { Dua, Grow, Gulir, Ikon, Judul, Kartu, Kembali, Mini, Muncul, Rise, Saklar, Seg, Sub, T, Tombol, useApl } from '../ui/kit';

export const PERAN = { lihat: 'Lihat saja', catat: 'Ikut mencatat' }, ITEM = [['lihat', 'Lihat saja'], ['catat', 'Ikut mencatat']];
const lalu = t => { const m = Math.max(0, Math.round((Date.now() - new Date(t)) / 6e4)); return m < 1 ? 'baru saja' : m < 60 ? `${m} menit yang lalu` : m < 1440 ? `${Math.round(m / 60)} jam yang lalu` : `${Math.round(m / 1440)} hari yang lalu`; };
function Permintaan({ r }) {
  const C = useC(), { pesan } = useApl(), [p, setP] = useState(r.role), [w, setW] = useState(0), [sibuk, setSibuk] = useState(false), n = r.name.split(' ')[0];
  const jawab = async y => { setSibuk(true); try { await net.jawab(r, y, p); pesan({ t: y ? `${n} sekarang bisa membuka catatanmu` : `Permintaan ${n} ditolak` }); } catch (e) { pesan({ t: e.message }); setSibuk(false); net.izin(); } };
  return <Grow from={0.9} at="top"><View onLayout={e => setW(e.nativeEvent.layout.width)}>{w > 0 && <Sobek lebar={w} warna={C.kertas} />}<View style={{ backgroundColor: C.kertas, padding: 18, gap: 14 }}><View><Sub s={20}>{n} minta akses</Sub><T s={15} k numberOfLines={1}>{[r.email, lalu(r.created_at)].filter(Boolean).join(', ')}</T></View><Seg label="Izin yang diberikan" items={ITEM} v={p} onChange={setP} /><View style={{ flexDirection: 'row', gap: 10 }}><Tombol kecil j="lembut" t="Tolak" off={sibuk} outer={{ flex: 1 }} style={{ minHeight: 52 }} onPress={() => jawab(false)} /><Tombol kecil t={`Izinkan ${n}`} off={sibuk} outer={{ flex: 2 }} style={{ minHeight: 52 }} onPress={() => jawab(true)} /></View></View></View></Grow>;
}
// Sudah masuk, tapi catatan online-nya belum terbuka. Di sini tidak boleh ada tombol login lagi.
export function BelumSiap() {
  const N = useNet(), C = useC(), { buka } = useApl();
  if (N.tanya) return <><T s={17} k>Di perangkat ini ada {N.tanya.n} catatan yang belum masuk ke akunmu. Pilih dulu mau digabung atau tidak.</T><Tombol t="Pilih sekarang" onPress={() => buka('gabung', { n: N.tanya.n })} /></>;
  if (N.galat) return <Kartu style={{ paddingVertical: 18, gap: 14 }}><View><T w={7} s={18} lh={1.3}>Kamu sudah masuk, tapi catatan online-mu belum bisa dibuka</T><T k style={{ marginTop: 6 }}>{N.galat.t}</T>{!!N.galat.kode && <T s={14} k style={{ marginTop: 6 }}>Kode masalah: {N.galat.kode}</T>}</View><Tombol t="Coba lagi" onPress={net.siapkan} /></Kartu>;
  return <View style={{ minHeight: 160, alignItems: 'center', justifyContent: 'center', gap: 12 }} aria-live="polite"><ActivityIndicator color={C.aksi} /><T k>{N.sesi ? 'Menyiapkan catatan online' : 'Memeriksa akunmu'}</T></View>;
}
export default function Bagikan() {
  const { st, buku } = useStore(), N = useNet(), C = useC(), { pesan, buka } = useApl(), envs = semuaEnv(st), [link, setLink] = useState(null), [salin, setSalin] = useState(false), [macet, setMacet] = useState(null), siap = !!(buku && N.sesi);
  const muat = () => { setMacet(null); api.link(buku.id).then(setLink, setMacet); };
  useEffect(() => { if (!siap) { if (N.sesi) net.siapkan(); return; } net.izin(); muat(); }, [siap, buku && buku.id]);
  const teks = `Buka link ini untuk minta akses ke catatan bulananku:\n${link}`, kirim = async () => { if (Platform.OS !== 'web') return Share.share({ message: teks }); if (navigator.share) try { return await navigator.share({ text: teks }); } catch (e) { if (e.name === 'AbortError') return; } menyalin(); };
  const menyalin = async () => { try { await navigator.clipboard.writeText(link); } catch { const t = document.createElement('textarea'); t.value = link; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } setSalin(true); setTimeout(() => setSalin(false), 2200); };
  const ganti = async () => { try { setLink(await api.link(buku.id, true)); pesan({ t: 'Link lama sudah mati. Kirim link yang baru.' }); } catch (e) { pesan({ t: e.message }); } };
  if (!siap) return <Gulir maks={640}><Kembali /><Judul>Bagikan catatanmu</Judul>{N.sesi === null ? <><T s={17} k>Masuk dulu supaya catatanmu tersimpan online. Setelah itu kamu bisa mengirim link, dan orang yang membukanya harus minta izin ke kamu.</T><Tombol t={N.sibuk ? 'Membuka Google' : 'Masuk dengan Google'} off={N.sibuk} onPress={() => net.google('bagikan')} /></> : <BelumSiap />}</Gulir>;
  const tutupi = N.sembunyi, saklar = (id, n, w, ikon = 'simpan') => { const on = !tutupi.includes(id); return <View key={id} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: id === MASUK ? 0 : 1, borderBottomColor: C.garis }}>{w ? <Mini w={w} /> : <View style={{ width: 32, alignItems: 'center' }}><Ikon n={ikon} /></View>}<View style={{ flex: 1, minWidth: 0 }}><T w={6} lh={1.25}>{n}</T><T s={14} k lh={1.3}>{on ? 'Terlihat' : 'Hanya kamu'}</T></View><Saklar on={on} l={`Tampilkan ${n}`} onChange={v => net.aturSembunyi(v ? tutupi.filter(x => x !== id) : [...tutupi, id])} /></View>; };
  return (
    <Gulir><Kembali /><Dua>
      <><Judul>Bagikan catatanmu</Judul>{N.minta.map(r => <Permintaan key={r.id} r={r} />)}
        <Rise d={80} style={{ gap: 8 }}><Sub>Link permintaan</Sub><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingLeft: 16, paddingRight: 6, borderRadius: 16, backgroundColor: C.kertas }}><T numberOfLines={1} style={{ flex: 1 }}>{link ? link.replace(/^https?:\/\//, '') : macet ? 'Link belum bisa dibuat' : 'Menyiapkan link'}</T>{macet && !link ? <Tombol kecil j="lembut" t="Coba lagi" onPress={muat} /> : <Tombol kecil j="lembut" t={salin ? 'Tersalin' : 'Salin'} off={!link} onPress={menyalin} />}</View>{macet && !link && <T s={15} c={C.awas}>{macet.message}{macet.kode ? ` Kode masalah: ${macet.kode}` : ''}</T>}<Tombol t="Kirim link" ikon="orang" off={!link} onPress={kirim} /><T s={15} k>Yang membuka link ini belum melihat apa pun sebelum kamu izinkan. Kamu mendapat email setiap ada yang minta izin.</T><Tombol kecil j="polos" t="Ganti dengan link baru" off={!link} onPress={ganti} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} warna={C.aksi} /></Rise></>
      <><Muncul i={1}><Sub style={{ paddingBottom: 6 }}>Yang terlihat</Sub><Kartu>{envs.map(e => saklar(e.id, e.n, e.w))}{saklar(CEKLIS, 'Ceklis bulanan', null, 'ceklis')}{saklar(MASUK, 'Uang masuk')}</Kartu></Muncul>
        <Muncul i={2}><Sub style={{ paddingBottom: 6 }}>Yang sudah punya akses</Sub>{N.orang.length ? <Kartu>{N.orang.map((o, i) => <View key={o.user_id} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i < N.orang.length - 1 ? 1 : 0, borderBottomColor: C.garis }}><View aria-hidden style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.lembut, alignItems: 'center', justifyContent: 'center' }}><T w={7}>{(o.name || '?')[0].toUpperCase()}</T></View><View style={{ flex: 1, minWidth: 0 }}><T w={6} lh={1.25} numberOfLines={1}>{o.name}</T><T s={14} k lh={1.3}>{PERAN[o.role]}</T></View><Tombol kecil j="polos" t="Ubah" warna={C.aksi} accessibilityLabel={`Ubah izin ${o.name}`} onPress={() => buka('ubahorang', { id: o.user_id })} /></View>)}</Kartu> : <T k>Belum ada siapa-siapa.</T>}</Muncul></>
    </Dua></Gulir>
  );
}
export function UbahOrang({ id }) {
  const { buku } = useStore(), N = useNet(), { tutup, pesan } = useApl(), o = N.orang.find(x => x.user_id === id), [p, setP] = useState(o ? o.role : 'lihat'); if (!o) return <T k>Orang ini sudah tidak punya akses.</T>;
  const jalan = async (f, t) => { try { await f(); await net.izin(); tutup(); pesan({ t }); } catch (e) { pesan({ t: e.message }); } };
  return <><T k>{o.email}</T><Seg label="Izin" items={ITEM} v={p} onChange={setP} /><View style={{ flexDirection: 'row', gap: 10 }}><Tombol j="awas" t="Cabut akses" outer={{ flex: 1 }} onPress={() => jalan(() => api.cabut(buku.id, id), `${o.name} tidak bisa membuka catatanmu lagi`)} /><Tombol t="Simpan" outer={{ flex: 1 }} onPress={() => jalan(() => api.aturPeran(buku.id, id, p), 'Izin diperbarui')} /></View></>;
}
