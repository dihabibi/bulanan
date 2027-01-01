import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { bagiOtomatis, bulanDari, bulanLain, jatahId, mulaiBulan, namaBulan, persen, ringkas, rp, semuaEnv, sudahMulai, tutupBulan, usulBulan } from '../data/uang.js';
import { ambil, ubah, useStore } from '../store';
import { useC } from '../theme';
import { Dua, Garis, Gulir, Ikon, IsianUang, Judul, Kartu, Kembali, Mini, Muncul, Stepper, T, Tombol, useApl, useLayar } from '../ui/kit';
import { Geser } from '../ui/geser';

// Membagi uang masuk ke amplop. Bulan yang belum dimulai otomatis terisi seperti bulan sebelumnya.
export default function Bagi() {
  const { st } = useStore(), C = useC(), L = useLayar(), { b, kini, buka, tutup, pesan } = useApl(), envs = semuaEnv(st), mulai = sudahMulai(st, b);
  const [masuk, setMasuk] = useState(() => (mulai ? ringkas(st, b, kini).masuk : usulBulan(st, b).masuk)), [jatah, setJatah] = useState(() => (mulai ? Object.fromEntries(envs.map(e => [e.id, (st.jatah[jatahId(b, e.id)] || { j: 0 }).j])) : usulBulan(st, b).jatah)), [sendiri, setSendiri] = useState(mulai || Object.values(jatah).some(Boolean));
  const gaji = st.tx['gaji:' + b], lain = mulai ? ringkas(st, b, kini).masuk - (gaji ? gaji.j : 0) : 0, J = id => jatah[id] || 0, X = id => (mulai && (st.jatah[jatahId(b, id)] || {}).x) || 0, total = envs.reduce((a, e) => a + J(e.id), 0), sisa = masuk - total, maks = Math.max(1000000, Math.ceil(Math.max(masuk, total) / 500000) * 500000);
  const ganti = (id, v) => { setSendiri(true); setJatah(x => ({ ...x, [id]: Math.max(0, v) })); }, gantiMasuk = v => { setMasuk(v); if (!sendiri) setJatah(bagiOtomatis(st, v)); };
  const [lebar, setLebar] = useState(0), pr = persen(envs.map(e => J(e.id)));
  const simpan = () => { ubah(s => mulaiBulan(s, b, { masuk: Math.max(0, masuk - lain), jatah })); tutup(); pesan({ t: mulai ? 'Jatah disimpan' : `${namaBulan(b)} dimulai` }); };
  return (
    <Gulir><Kembali /><Dua>
      <><Judul>Bagi uang {namaBulan(b)}</Judul><IsianUang label="Uang masuk bulan ini" v={masuk} onChange={gantiMasuk} s={28} style={{ minHeight: 64 }} autoFocus={!masuk} />{lain > 0 && <T s={15} k>Termasuk {rp(lain)} yang kamu catat sendiri di Riwayat.</T>}
        {total > 0 && <View onLayout={e => setLebar(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', gap: 2, height: 28 }} aria-hidden>{envs.map((e, i) => J(e.id) > 0 && <View key={e.id} style={{ flex: J(e.id), minWidth: 4, borderRadius: 4, backgroundColor: (C.env[e.w] || C.env.jingga)[0], alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{(J(e.id) / total) * lebar >= 30 && <T s={14} w={6} lh={1.1} c={C.at} numberOfLines={1}>{pr[i]}</T>}</View>)}</View>}
        {masuk > 0 && (sisa === 0 ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Ikon n="cek" s={20} /><T w={6}>Semua uang sudah punya amplop.</T></View> : <T w={6} c={sisa < 0 ? C.awas : C.tinta}>{sisa > 0 ? `${rp(sisa)} belum masuk amplop mana pun.` : `Kelebihan ${rp(-sisa)}. Kurangi salah satu amplop.`}</T>)}</>
      <>{envs.map((e, i) => <Muncul key={e.id} i={i}><Kartu style={{ paddingTop: 12, paddingBottom: 6, paddingRight: 12 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>{L.iw > 350 && <Mini w={e.w} s={34} />}<View style={{ flex: 1, minWidth: 0 }}><View style={{ flexDirection: 'row', gap: 8 }}><T s={15} k lh={1.25} numberOfLines={2} style={{ flexShrink: 1 }}>{e.n}</T>{total > 0 && <T s={15} w={6} lh={1.25}>{pr[i]}</T>}</View></View><Stepper l={e.n} onMin={() => ganti(e.id, J(e.id) - 50000)} onPlus={() => ganti(e.id, J(e.id) + 50000)} /></View><IsianUang accessibilityLabel={`Tulis jumlah untuk ${e.n}`} v={J(e.id)} onChange={v => ganti(e.id, v)} s={20} style={{ minHeight: 48, marginTop: 8, backgroundColor: C.bg }} />{X(e.id) > 0 && <T s={14} k style={{ marginTop: 6 }}>Ditambah sisa {namaBulan(bulanLain(b, -1))} {rp(X(e.id))}. Ubah dari halaman amplopnya.</T>}<Geser l={`Jatah ${e.n}`} max={maks} step={50000} v={Math.min(maks, J(e.id))} onChange={v => ganti(e.id, v)} /></Kartu></Muncul>)}
        <Tombol j="polos" ikon="tambah" t="Tambah amplop" style={{ minHeight: 48 }} onPress={() => buka('ubahamplop')} /><Tombol t={mulai ? 'Simpan' : `Mulai ${namaBulan(b)}`} off={!total && !masuk} onPress={simpan} /></>
    </Dua></Gulir>
  );
}

// Bulan baru: kategori dan jatah bulan sebelumnya dipakai lagi, tinggal satu ketukan.
export function BulanBaru() { // sisa bulan lalu ikut, tetap di amplopnya masing-masing
  const { st } = useStore(), L = useLayar(), { b, buka, tutup, pesan, kosongDua } = useApl(), u = useMemo(() => usulBulan(st, b), []), envs = semuaEnv(st), [masuk, setMasuk] = useState(u.masuk), [ubahMasuk, setUbah] = useState(false), nl = u.dari ? namaBulan(u.dari) : '', lalu = bulanLain(b, -1), bawa = id => u.sisa[id] || 0, ikut = Object.values(u.sisa).reduce((a, j) => a + j, 0);
  const jalan = () => { const dulu = ambil().st; ubah(s => { const n = mulaiBulan(s, b, { masuk, jatah: u.jatah }); return u.dari === lalu && !s.bulan[lalu] ? tutupBulan(n, lalu) : n; }); return dulu; };
  const mulai = () => { const dulu = jalan(); kosongDua(); pesan({ t: `${namaBulan(b)} dimulai dengan amplop yang sama`, aksi: { t: 'Batalkan', f: () => ubah(() => dulu) } }); };
  return (
    <Gulir><Kembali /><Dua>
      <><Judul>{namaBulan(b)} sudah mulai</Judul><T s={17} k>Kategori dan jatah {nl} dipakai lagi.{ikut > 0 ? ` Sisa ${nl} ${rp(ikut)} ikut, tetap di kategorinya masing-masing.` : ''} Tinggal mulai, atau ubah dulu yang perlu.</T>
        {ubahMasuk ? <IsianUang label="Uang masuk bulan ini" v={masuk} onChange={setMasuk} autoFocus /> : <Kartu style={{ paddingVertical: 14, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><T s={15} k>Uang masuk, sama seperti {nl}</T><T w={7} s={24}>{rp(masuk)}</T></View><Tombol kecil j="lembut" t="Ubah" onPress={() => setUbah(true)} accessibilityLabel="Ubah uang masuk" /></Kartu>}</>
      <><Kartu>{envs.map((e, i) => <View key={e.id}>{i > 0 && <Garis />}<View style={{ minHeight: 66, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>{L.iw > 350 && <Mini w={e.w} s={34} />}<View style={{ flex: 1, minWidth: 0 }}><T w={6} s={17} lh={1.25}>{e.n}</T><T s={14} k lh={1.3}>{bawa(e.id) ? `ditambah sisa ${nl} ${rp(bawa(e.id))}` : 'jatah sebulan'}</T></View><T w={7} s={18}>{rp((u.jatah[e.id] || 0) + bawa(e.id))}</T></View></View>)}</Kartu>
        <Tombol t={`Mulai ${namaBulan(b)}`} onPress={mulai} /><Tombol j="polos" t="Ubah jatah dulu" style={{ minHeight: 48 }} onPress={() => { jalan(); tutup(); setTimeout(() => buka('bagi'), 380); }} /></>
    </Dua></Gulir>
  );
}

// Menutup bulan yang sudah lewat: sisa tiap amplop ikut ke bulan berikutnya, tetap di amplopnya.
export function Tutup({ b: t }) {
  const { st } = useStore(), L = useLayar(), { kini, setB, ganti, tutup, pesan } = useApl(), depan = bulanLain(t, 1), R = useMemo(() => ringkas(st, t, depan + '-01'), []), l = R.envs.filter(e => e.sisa > 0), nanti = !sudahMulai(st, depan) && depan === bulanDari(kini), nd = namaBulan(depan);
  const lanjut = () => { if (nanti) { setB(depan); return ganti('bulanbaru'); } const dulu = ambil().st; ubah(s => tutupBulan(s, t)); tutup(); pesan({ t: l.length ? `Sisa ${namaBulan(t)} sudah ikut ke ${nd}` : `${namaBulan(t)} ditutup`, aksi: { t: 'Batalkan', f: () => ubah(() => dulu) } }); };
  return (
    <Gulir maks={640}><Kembali /><Judul>{l.length ? `${namaBulan(t)} selesai, sisa ${rp(l.reduce((a, e) => a + e.sisa, 0))}` : `${namaBulan(t)} selesai`}</Judul>
      <T s={17} k>{l.length ? `Sisa tiap amplop ikut ke ${nd}, tetap di kategorinya masing-masing.` : 'Tidak ada sisa di amplop mana pun.'}</T>
      {l.length > 0 && <Kartu>{l.map((e, i) => <View key={e.id}>{i > 0 && <Garis />}<View style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12 }}>{L.iw > 350 && <Mini w={e.w} s={34} />}<T w={6} s={17} lh={1.25} style={{ flex: 1 }}>{e.n}</T><T w={7} s={18}>{rp(e.sisa)}</T></View></View>)}</Kartu>}
      <Tombol t={nanti ? 'Lanjut' : l.length ? `Bawa ke ${nd}` : `Tutup ${namaBulan(t)}`} onPress={lanjut} /></Gulir>
  );
}
