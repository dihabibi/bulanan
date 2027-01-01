import { memo, useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { angka, bulanDari, buang, CEKLIS, hariKe, namaBulan, rp, semuaEnv, tagihanTx, taruh } from '../data/uang.js';
import { bacaCeklis, belumJumlah, centang, daftarCeklis, kelompokkan, simpanCeklis, tambahCeklis } from '../data/ceklis.js';
import { ambil, ubah, useStore } from '../store';
import { useC } from '../theme';
import { Grow, Gulir, Ikon, IkonBtn, Isian, IsianUang, Judul, Kartu, Kembali, PilihAmplop, Pil, polos, Press, Rise, Seg, Stepper, Sub, T, Tombol, useApl, useLayar } from '../ui/kit';

const Kotak = ({ on }) => { const C = useC(); return <View style={{ width: 28, height: 28, borderRadius: 9, borderWidth: 2, borderColor: on ? C.aksi : C.pudar, backgroundColor: on ? C.aksi : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Grow><Ikon n="cek" s={18} c={C.aksiT} w={2.6} /></Grow>}</View>; };
// Satu baris. Hanya digambar ulang kalau isinya sendiri berubah.
const Baris = memo(function Baris({ id, n, j, ket, lewat, on, bisa, punya, akhir, tekan, ubahIni }) {
  const C = useC();
  return <View role="listitem" style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: akhir ? 0 : 1, borderBottomColor: C.garis }}>
    <Pressable role="checkbox" aria-checked={on} disabled={!bisa} accessibilityLabel={[n, j ? rp(j) : '', ket].filter(Boolean).join(', ')} onPress={() => tekan(id)} style={{ flex: 1, minWidth: 0, minHeight: 58, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 13 }}><Kotak on={on} />
      <View style={{ flex: 1, minWidth: 0 }}><View style={{ flexDirection: 'row', gap: 12 }}><T w={6} s={17} lh={1.25} k={on} style={[{ flex: 1, minWidth: 0 }, on && { textDecorationLine: 'line-through' }]}>{n}</T>{j > 0 && <T w={on ? 5 : 7} s={17} k={on} lh={1.25}>{angka(j)}</T>}</View>{!!ket && <T s={14} lh={1.35} c={lewat ? C.awas : C.pudar}>{ket}</T>}</View></Pressable>
    {punya && <IkonBtn n="kanan" s={18} l={`Ubah ${n}`} onPress={() => ubahIni(id)} style={{ marginRight: -12 }} />}
  </View>;
});

export default function Ceklis() {
  const { st } = useStore(), C = useC(), { b, kini, buka, pesan, peran, bisaUbah } = useApl(), [hanya, setHanya] = useState(false), punya = peran === 'semua', bulanIni = b === bulanDari(kini), l = useMemo(() => daftarCeklis(st, b), [st.tagihan, st.tx, b]), selesai = l.filter(x => x.lunas).length, belum = l.length - selesai, sisa = belumJumlah(l), tampil = hanya ? l.filter(x => !x.lunas) : l;
  const G = useMemo(() => { const semua = new Map(kelompokkan(l).map(k => [k.g, k])); return kelompokkan(tampil).map(k => ({ ...semua.get(k.g), bagian: k.bagian.map(p => ({ ...p, j: semua.get(k.g).bagian.find(q => q.s === p.s).j })) })); }, [l, hanya]);
  const F = useMemo(() => ({
    tekan: id => { const t = daftarCeklis(ambil().st, b).find(x => x.id === id); if (!t) return; ubah(s => centang(s, t, b, kini)); const e = t.e !== CEKLIS && ambil().st.env[t.e]; if (e) pesan({ t: t.lunas ? `${t.n} dikembalikan ke ${e.n}` : `${t.n} dicatat dari ${e.n}`, aksi: { t: 'Batalkan', f: () => ubah(s => centang(s, t, b, kini)) } }); },
    ubahIni: id => buka('ubahceklis', { id }),
  }), [b, kini, buka, pesan]);
  const ket = t => { const e = t.e !== CEKLIS && (st.env[t.e] || { n: 'amplop lama' }).n, h = t.t ? t.t - hariKe(kini) : 99; return [t.t ? (t.lunas || !bulanIni || h > 0 ? `Tanggal ${t.t}` : h ? `Lewat ${-h} hari` : 'Hari ini') : '', t.k, e ? `dari ${e}` : ''].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()); };
  const kepala = <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><Judul>Ceklis</Judul><Press onPress={() => buka('pilihbulan')} accessibilityLabel={`${namaBulan(b, true)}, ganti bulan`} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}><T w={6}>{namaBulan(b, true)}</T><Ikon n="bawah" s={18} /></Press></View>;
  if (!l.length) return <Gulir maks={640}>{kepala}<T s={17} k>{punya ? 'Semua yang harus dibayar, ditransfer, atau disisihkan tiap bulan. Bulan depan centangnya kosong lagi, daftarnya tetap.' : 'Ceklis ini belum diisi, atau belum dibuka pemiliknya.'}</T>{punya && <><Tombol t="Tempel dari catatan" onPress={() => buka('tempelceklis')} /><Tombol j="lembut" ikon="tambah" t="Tambah satu-satu" onPress={() => buka('ubahceklis')} /></>}</Gulir>;
  return (
    <Gulir maks={760}>{kepala}
      <View style={{ gap: 10 }}><T w={6} s={18} lh={1.3}>{belum ? `${selesai} dari ${l.length} selesai${sisa ? `, tinggal ${rp(sisa)}` : ''}` : `${namaBulan(b)} beres semua`}</T>
        <View role="progressbar" aria-label="Ceklis yang selesai" aria-valuemin={0} aria-valuemax={l.length} aria-valuenow={selesai} style={{ height: 10, borderRadius: 5, backgroundColor: C.lembut, overflow: 'hidden' }}><View style={[{ height: 10, borderRadius: 5, backgroundColor: C.aksi, width: `${(selesai / l.length) * 100}%` }, { transitionProperty: 'width', transitionDuration: '300ms' }]} /></View></View>
      <View style={{ flexDirection: 'row', gap: 8 }}><Pil t={`Semua ${l.length}`} on={!hanya} onPress={() => setHanya(false)} /><Pil t={`Belum ${belum}`} on={hanya} onPress={() => setHanya(true)} /></View>
      {!G.length && <T k>Tidak ada yang tersisa. Ketuk Semua untuk melihat yang sudah selesai.</T>}
      {G.map((k, i) => <Rise key={k.g || '-'} d={Math.min(i, 5) * 60} y={14} style={{ gap: 10 }}>
        {(!!k.g || G.length > 1) && <View style={{ gap: 2 }}><View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}><Sub s={20} style={{ flexShrink: 1 }}>{k.g || 'Lainnya'}</Sub>{k.j > 0 && <T w={7} s={18}>{rp(k.j)}</T>}</View>
          {k.masuk > 0 && <T s={15} lh={1.35} c={k.masuk < k.j ? C.awas : C.pudar}>{k.masuk === k.j ? `Masuk ${rp(k.masuk)}, pas.` : k.masuk > k.j ? `Masuk ${rp(k.masuk)}, ${rp(k.masuk - k.j)} belum ada tujuannya.` : `Masuk ${rp(k.masuk)}, kurang ${rp(k.j - k.masuk)}.`}</T>}</View>}
        {k.bagian.map(p => <Kartu key={p.s || '-'} role="list" aria-label={p.s || k.g || 'Ceklis'}>{!!p.s && <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 14, paddingBottom: 4 }}><T w={6} s={15} k lh={1.25} style={{ flexShrink: 1 }}>{p.s}</T>{p.j > 0 && <T w={6} s={15} k lh={1.25}>{angka(p.j)}</T>}</View>}
          {p.l.map((t, j) => <Baris key={t.id} id={t.id} n={t.n} j={t.j} ket={ket(t)} lewat={!t.lunas && bulanIni && t.t > 0 && t.t < hariKe(kini)} on={t.lunas} bisa={punya || (peran === 'catat' && (!t.lunas || bisaUbah(st.tx[tagihanTx(t.id, b)])))} punya={punya} akhir={j === p.l.length - 1} tekan={F.tekan} ubahIni={F.ubahIni} />)}</Kartu>)}
      </Rise>)}
      {punya && <View style={{ gap: 4 }}><Tombol j="lembut" ikon="tambah" t="Tambah ceklis" onPress={() => buka('ubahceklis')} /><Tombol j="polos" t="Tempel dari catatan" onPress={() => buka('tempelceklis')} /></View>}
    </Gulir>
  );
}

// Menempel catatan, lalu melihat hasilnya dulu sebelum disimpan
export function TempelCeklis() {
  const { st } = useStore(), C = useC(), L = useLayar(), { b, tutup, pesan } = useApl(), [teks, setTeks] = useState(''), ada = Object.keys(st.tagihan).length, [cara, setCara] = useState('tambah'), { items, beda } = useMemo(() => bacaCeklis(teks), [teks]), G = useMemo(() => kelompokkan(items), [items]);
  const tempel = async () => { try { setTeks(await navigator.clipboard.readText()); } catch { pesan({ t: 'Tekan lama di kotaknya, lalu pilih Tempel.' }); } }, simpan = () => { const dulu = ambil().st.tagihan, ganti = ada > 0 && cara === 'ganti'; ubah(s => tambahCeklis(s, items, b, ganti)); tutup(); pesan({ t: `${items.length} ceklis disimpan`, aksi: { t: 'Batalkan', f: () => ubah(s => ({ ...s, tagihan: dulu })) } }); };
  return (
    <Gulir maks={760}><Kembali /><Judul>Tempel catatanmu</Judul>
      <View style={{ gap: 10 }}><TextInput multiline accessibilityLabel="Catatan ceklis" value={teks} onChangeText={x => setTeks(x.slice(0, 20000))} autoCorrect={false} placeholder={'BRI =>\n150.000 Internet\n90.000 Arisan\n\nJago =>\n• Transfer\n500.000 Transfer ke ibu'} placeholderTextColor={C.pudar} style={[{ height: items.length ? 130 : L.pendek ? 150 : 210, borderRadius: 16, backgroundColor: C.kertas, padding: 16, fontFamily: 'G4', fontSize: 16, lineHeight: 23, color: C.tinta, textAlignVertical: 'top' }, polos]} />
        {!teks && typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText && <Tombol j="lembut" t="Ambil yang baru disalin" onPress={tempel} />}</View>
      {!items.length ? <T k>{teks.trim() ? 'Belum ada yang terbaca. Tulis satu per baris, misalnya “280.000 Listrik”.' : 'Salin catatan lamamu, lalu tempel di sini. Kelompok, jumlah, dan tanggalnya dikenali sendiri.'}</T> : <>
        <Sub>{items.length} ceklis terbaca</Sub>
        {beda.map(x => <T key={x.n} c={C.awas} w={6}>{x.n}: di catatan tertulis {rp(x.tulis)}, tapi kalau dijumlah {rp(x.hitung)}.</T>)}
        {G.map(k => <View key={k.g || '-'} style={{ gap: 8 }}>{!!k.g && <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T w={7} s={17} style={{ flexShrink: 1 }}>{k.g}</T>{k.j > 0 && <T w={7}>{rp(k.j)}</T>}</View>}
          <Kartu style={{ paddingVertical: 10, gap: 8 }}>{k.bagian.map(p => <View key={p.s || '-'} style={{ gap: 6 }}>{!!p.s && <T w={6} s={15} k style={{ paddingTop: 4 }}>{p.s}</T>}{p.l.map((t, i) => <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'baseline' }}><T s={16} lh={1.3} style={{ flex: 1 }}>{t.n}{t.t ? `, tanggal ${t.t}` : ''}{t.k ? <T s={14} k>{` (${t.k})`}</T> : ''}</T>{t.j > 0 && <T s={16} w={6} lh={1.3}>{angka(t.j)}</T>}</View>)}</View>)}</Kartu></View>)}
        {ada > 0 && <Seg label="Ceklis yang sudah ada" v={cara} onChange={setCara} items={[['tambah', 'Tambahkan'], ['ganti', `Ganti ${ada} yang lama`]]} />}
        <Tombol t={`Simpan ${items.length} ceklis`} onPress={simpan} /></>}
    </Gulir>
  );
}

// Menambah atau mengubah satu ceklis (lembar bawah)
export function UbahCeklis({ id }) {
  const { st } = useStore(), { b, tutup, pesan } = useApl(), lama = id && st.tagihan[id], [n, setN] = useState(lama ? lama.n : ''), [j, setJ] = useState(lama ? lama.j : 0), [k, setK] = useState(lama ? lama.k || '' : ''), [t, setT] = useState(lama ? lama.t : 0), [e, setE] = useState(lama ? lama.e : CEKLIS), envs = semuaEnv(st);
  const jadi = (g, s) => (s ? `${g}, ${s}` : g), K = useMemo(() => { const m = new Map(); daftarCeklis(st, b).forEach(x => x.g && m.set(jadi(x.g, x.s), [x.g, x.s || ''])); return [...m]; }, []), [kel, setKel] = useState(lama ? jadi(lama.g || '', lama.s) : ''), [baru, setBaru] = useState(null);
  const simpan = () => { const [g, s] = baru === null ? (K.find(x => x[0] === kel) || [0, ['', '']])[1] : baru.split('/').map(x => x.trim()).concat(''); ubah(st => simpanCeklis(st, { ...(id ? { id } : {}), n: n.trim(), j, k: k.trim(), t, e, g, s }, b)); tutup(); pesan({ t: id ? 'Ceklis diperbarui' : `${n.trim()} masuk ceklis` }); }, hapus = () => { const dulu = ambil().st.tagihan[id]; ubah(s => buang(s, 'tagihan', id)); tutup(); pesan({ t: `${lama.n} dihapus`, aksi: { t: 'Batalkan', f: () => ubah(s => taruh(s, 'tagihan', dulu)) } }); };
  return <><Isian label="Yang harus dilakukan" placeholder="Misalnya Transfer ke ibu" value={n} onChangeText={x => setN(x.slice(0, 80))} autoFocus={!id} /><IsianUang label="Jumlah, boleh kosong" v={j} onChange={setJ} />
    <View style={{ gap: 8 }}><T w={6}>Kelompok</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Pil t="Tanpa kelompok" on={baru === null && !kel} onPress={() => { setBaru(null); setKel(''); }} />{K.map(([x]) => <Pil key={x} t={x} on={baru === null && kel === x} onPress={() => { setBaru(null); setKel(x); }} />)}<Pil t="Kelompok baru" on={baru !== null} onPress={() => setBaru('')} /></View>{baru !== null && <Isian accessibilityLabel="Nama kelompok baru" placeholder="Misalnya BRI, atau BRI / Transfer" value={baru} onChangeText={x => setBaru(x.slice(0, 80))} autoFocus />}</View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><T w={6}>Tanggal</T><T k>{t ? `Tiap tanggal ${t}` : 'Kapan saja'}</T></View><Stepper l="tanggal" onMin={() => setT(x => (x > 0 ? x - 1 : 31))} onPlus={() => setT(x => (x < 31 ? x + 1 : 0))} /></View>
    <Isian label="Keterangan, boleh kosong" value={k} onChangeText={x => setK(x.slice(0, 160))} />
    <View style={{ gap: 8 }}><T w={6}>Catat juga sebagai pengeluaran</T><View style={{ flexDirection: 'row' }}><Pil t="Tidak, cukup dicentang" on={e === CEKLIS} onPress={() => setE(CEKLIS)} /></View><PilihAmplop envs={envs} v={e} onChange={setE} /><T s={15} k>{e === CEKLIS ? 'Dicentang saja, uang di amplop tidak berubah.' : `Begitu dicentang, ${j ? rp(j) : 'jumlahnya'} keluar dari ${(envs.find(x => x.id === e) || { n: 'amplopnya' }).n}.`}</T></View>
    <View style={{ flexDirection: 'row', gap: 10 }}>{id && <Tombol j="awas" t="Hapus" outer={{ flex: 1 }} onPress={hapus} />}<Tombol t="Simpan" outer={{ flex: 2 }} off={!n.trim() || (e !== CEKLIS && !j)} onPress={simpan} /></View></>;
}
