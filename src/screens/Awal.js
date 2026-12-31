import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { AJAKAN, api, net, useNet } from '../cloud/online';
import { atur } from '../store';
import { useC } from '../theme';
import { Amplop, Tertutup } from '../ui/amplop';
import { Grow, Judul, Rise, Seg, T, Tombol, useLayar } from '../ui/kit';
import { ITEM } from './Bagikan';

function Dua({ gambar, tinggi, children }) { // gambar di atas (HP tegak) atau di samping (tablet, HP miring)
  const C = useC(), L = useLayar(), sam = L.w >= 760 || (L.pendek && L.w >= 520), k = Math.min(1, sam ? Math.min((L.w / 2 - 20) / 330, (L.h - 20) / 330) : Math.min((L.w - 24) / 330, (L.h * 0.46) / 300));
  return <ScrollView contentContainerStyle={{ flexGrow: 1, flexDirection: sam ? 'row' : 'column' }}><View style={{ flex: sam ? 1 : undefined, flexGrow: 1, minHeight: sam ? undefined : tinggi * k, backgroundColor: C.lembut, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><View style={{ width: 330, height: 300, transform: [{ scale: k * (sam && L.w > 1000 ? 1.35 : 1) }], marginVertical: -((1 - k) * 300) / 2 }}>{gambar}</View></View><View style={{ flex: sam ? 1 : undefined, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 26, justifyContent: 'center' }}><View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', gap: 14 }}>{children}</View></View></ScrollView>;
}
const Taruh = ({ x, y, r, d, children }) => <View style={{ position: 'absolute', left: x, top: y, transform: [{ rotate: `${r}deg` }] }}><Rise y={70} d={d} ms={900}>{children}</Rise></View>;

export function Masuk() {
  const N = useNet(), L = useLayar();
  return <Dua tinggi={320} gambar={<><Taruh x={0} y={44} r={-9} d={250}><Amplop w="pribadi" f={0.6} lebar={156} d={700} /></Taruh><Taruh x={172} y={28} r={8} d={350}><Amplop w="anak" f={0.8} lebar={156} d={800} /></Taruh><Taruh x={74} y={100} r={-1} d={120}><Amplop w="pokok" f={0.95} lebar={182} d={600} /></Taruh></>}>
    <Judul s={Math.max(31, Math.min(44, L.w * 0.09))}>Uang sebulan, dibagi ke amplop</Judul><T s={17} k>Catat lewat tulisan, suara, atau foto nota. Sisa tiap amplop langsung kelihatan.</T>
    <Tombol t={N.sibuk ? 'Membuka Google' : 'Masuk dengan Google'} off={N.sibuk} onPress={() => net.google('beranda')} outer={{ marginTop: 6 }} /><Tombol j="polos" t="Coba dulu tanpa masuk" style={{ minHeight: 48 }} onPress={() => atur({ masuk: true })} /><T s={14} k style={{ textAlign: 'center' }}>Catatanmu hanya bisa dibuka olehmu, sampai kamu mengizinkan orang lain.</T></Dua>;
}

// Dibuka dari link orang lain. Sebelum diizinkan, yang terlihat hanya nama pemiliknya.
export function Ajakan({ onSelesai, pesan }) {
  const C = useC(), N = useNet(), [i, setI] = useState(null), [salah, setSalah] = useState(null), [p, setP] = useState('lihat'), [sibuk, setSibuk] = useState(false), id = N.sesi ? N.sesi.id : N.sesi;
  const muat = useCallback(async () => { try { const x = await api.info(AJAKAN); setI(x); setSalah(null); return x; } catch (e) { setSalah(e); return null; } }, []);
  useEffect(() => { if (id === undefined) return; muat(); }, [id]);
  const buka = useCallback(async bk => { const l = await net.cek(), b = l && l.find(x => x.id === bk); if (!b) return; await net.bukaBuku(b); onSelesai(); if (b.peran !== 'owner') pesan({ t: `Kamu sekarang bisa membuka catatan ${b.nama}` }); }, []);
  useEffect(() => { if (i && i.book) { buka(i.book); return; } if (!i || i.mine !== 'pending') return; const cek = () => !document.hidden && muat(), t = setInterval(cek, 8000); document.addEventListener('visibilitychange', cek); return () => { clearInterval(t); document.removeEventListener('visibilitychange', cek); }; }, [i && i.mine, i && i.book]);
  const jalan = f => async () => { setSibuk(true); try { await f(); await muat(); } catch (e) { pesan({ t: e.message }); await muat(); } setSibuk(false); }, n = i ? i.owner.split(' ')[0] : '', pergi = <Tombol j="polos" t="Buka catatanku sendiri" style={{ minHeight: 48 }} onPress={() => { onSelesai(); net.selesaiTamu(); if (N.sesi) net.siapkan(); }} />;
  return <Dua tinggi={270} gambar={<><Taruh x={6} y={52} r={-8} d={200}><Tertutup w="anak" lebar={150} /></Taruh><Taruh x={168} y={46} r={7} d={300}><Tertutup w="pribadi" lebar={150} /></Taruh><Taruh x={74} y={120} r={0} d={100}><Tertutup w="pokok" lebar={180} /></Taruh></>}>
    {salah ? <><Judul s={30}>{salah.kind === 'link' ? 'Link ini sudah tidak berlaku' : 'Belum bisa dibuka'}</Judul><T s={17} k>{salah.message}</T>{salah.kind !== 'link' && <Tombol t="Coba lagi" onPress={muat} />}{pergi}</>
      : !i || i.book ? <View style={{ minHeight: 160, justifyContent: 'center' }}><ActivityIndicator color={C.aksi} /></View>
      : i.mine === 'pending' ? <Grow key="t"><View style={{ gap: 14 }}><Judul s={30}>Permintaan terkirim</Judul><T s={17} k>Halaman ini terbuka sendiri begitu {n} mengizinkan. Kabari {n} juga, supaya cepat dibuka.</T><Tombol j="lembut" t="Batalkan permintaan" off={sibuk} onPress={jalan(() => api.batalMinta(AJAKAN))} />{pergi}</View></Grow>
      : <Grow key="m"><View style={{ gap: 14 }}><Judul s={30}>Catatan bulanan {n} masih tertutup</Judul><T s={17} k>{i.mine === 'rejected' ? `Permintaanmu sebelumnya ditolak. Kamu masih bisa minta lagi.` : `Minta akses dulu. ${n} mendapat kabar, lalu memilih mengizinkan atau menolak.`}</T>
        {N.sesi ? <><Seg label="Izin yang diminta" items={ITEM} v={p} onChange={setP} /><Tombol t="Minta akses" off={sibuk} onPress={jalan(() => api.minta(AJAKAN, p, N.sesi.nama))} /><T s={14} k style={{ textAlign: 'center' }}>Masuk sebagai {N.sesi.email}</T></> : <Tombol t={N.sibuk ? 'Membuka Google' : 'Masuk dengan Google'} off={N.sibuk} onPress={() => net.google('beranda')} />}{pergi}</View></Grow>}
  </Dua>;
}
// Perangkat ini sudah berisi catatan, dan akunnya juga
export function Gabung({ n, tutup }) { const jawab = y => { tutup(); net.jawabTanya(y); }; return <><T>Akun ini sudah punya catatan online, dan di perangkat ini ada {n} catatan yang belum masuk ke sana.</T><Tombol t="Gabungkan keduanya" onPress={() => jawab(true)} /><Tombol j="lembut" t="Pakai yang online saja" onPress={() => jawab(false)} /><T s={14} k>Kalau dipilih yang online saja, {n} catatan di perangkat ini dibuang.</T></>; }
