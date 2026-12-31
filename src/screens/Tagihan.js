import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { bayar, buang, bulanDari, daftarTagihan, hariKe, idBaru, namaBulan, rp, semuaEnv, taruh } from '../data/uang.js';
import { tebak } from '../data/catat.js';
import { ambil, ubah, useStore } from '../store';
import { useC } from '../theme';
import { Grow, Gulir, Ikon, IkonBtn, Isian, IsianUang, Judul, Kartu, Kembali, PilihAmplop, Rise, Stepper, T, Tombol, useApl } from '../ui/kit';

export default function Tagihan() {
  const { st } = useStore(), C = useC(), { b, kini, buka, pesan, peran } = useApl(), l = daftarTagihan(st, b), sisa = l.filter(t => !t.lunas), punya = peran === 'semua', bulanIni = b === bulanDari(kini);
  const centang = t => { ubah(s => bayar(s, t, b, kini)); pesan({ t: t.lunas ? `${t.n} belum dibayar` : `${t.n} dibayar dari ${(st.env[t.e] || { n: 'amplop' }).n}` }); }, ket = t => { const e = (st.env[t.e] || { n: 'amplop lama' }).n, h = hariKe(t.d) - hariKe(kini); return t.lunas ? `Sudah dibayar, dari ${e}` : bulanIni && h < 0 ? `Lewat ${-h} hari, dari ${e}` : bulanIni && h === 0 ? `Hari ini, dari ${e}` : `Tanggal ${hariKe(t.d)}, dari ${e}`; };
  return (
    <Gulir maks={760}><Kembali /><Judul>{!l.length ? 'Tagihan rutin' : sisa.length ? `${sisa.length} tagihan lagi, ${rp(sisa.reduce((a, t) => a + t.j, 0))}` : `Tagihan ${namaBulan(b)} sudah lunas`}</Judul>
      {l.length > 0 && <Kartu role="list">{l.map((t, i) => <Rise key={t.id} d={i * 45} y={12} role="listitem" style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: i < l.length - 1 ? 1 : 0, borderBottomColor: C.garis }}>
        <Pressable role="checkbox" aria-checked={t.lunas} disabled={!punya} accessibilityLabel={`${t.n}, ${rp(t.j)}, ${ket(t)}`} onPress={() => centang(t)} style={{ flex: 1, minWidth: 0, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 14 }}><View style={{ width: 28, height: 28, borderRadius: 9, borderWidth: 2, borderColor: C.tinta, backgroundColor: t.lunas ? C.tinta : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{t.lunas && <Grow><Ikon n="cek" s={18} c={C.bg} w={2.4} /></Grow>}</View><View style={{ flex: 1, minWidth: 0 }}><T w={6} s={17} lh={1.25}>{t.n}</T><T s={14} lh={1.3} c={!t.lunas && bulanIni && t.d < kini ? C.awas : C.pudar}>{ket(t)}</T></View><T w={7}>{rp(t.j)}</T></Pressable>
        {punya && <IkonBtn n="kanan" s={18} l={`Ubah ${t.n}`} onPress={() => buka('ubahtagihan', { id: t.id })} style={{ marginRight: -12 }} />}</Rise>)}</Kartu>}
      <T k>{l.length ? 'Centang kalau sudah dibayar. Amplopnya langsung berkurang, dan tagihannya muncul lagi bulan depan.' : 'Catat yang harus dibayar tiap bulan, misalnya kontrakan, listrik, atau iuran sekolah. Tiap awal bulan daftarnya muncul lagi, tinggal dicentang.'}</T>
      {punya && <Tombol j={l.length ? 'lembut' : 'utama'} ikon="tambah" t="Tambah tagihan" onPress={() => buka('ubahtagihan')} />}
    </Gulir>
  );
}
export function UbahTagihan({ id }) {
  const { st } = useStore(), C = useC(), { b, kini, tutup, pesan } = useApl(), lama = id && st.tagihan[id], [n, setN] = useState(lama ? lama.n : ''), [j, setJ] = useState(lama ? lama.j : 0), [t, setT] = useState(lama ? lama.t : hariKe(kini)), [e, setE] = useState(lama ? lama.e : null), envs = semuaEnv(st).filter(x => !x.simpan), pilih = e || (n.trim() && envs.some(x => x.id === tebak(st, n)) ? tebak(st, n) : (envs[0] || {}).id);
  const simpan = () => { const k = id || idBaru(); ubah(s => taruh(s, 'tagihan', { id: k, n: n.trim(), j, e: pilih, t, dari: lama ? lama.dari : b })); tutup(); pesan({ t: id ? 'Tagihan diperbarui' : `${n.trim()} masuk ke tagihan rutin` }); }, hapus = () => { const dulu = ambil().st.tagihan[id]; ubah(s => buang(s, 'tagihan', id)); tutup(); pesan({ t: `${lama.n} dihapus`, aksi: { t: 'Batalkan', f: () => ubah(s => taruh(s, 'tagihan', dulu)) } }); };
  return <><Isian label="Nama tagihan" placeholder="Misalnya Listrik" value={n} onChangeText={x => setN(x.slice(0, 40))} autoFocus={!id} /><IsianUang label="Jumlah tiap bulan" v={j} onChange={setJ} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.kertas, borderRadius: 16, padding: 8, paddingLeft: 16 }}><View style={{ flex: 1 }}><T s={15} k>Dibayar tiap tanggal</T><T w={7} s={20}>{t}</T></View><Stepper l="tanggal" onMin={() => setT(x => (x > 1 ? x - 1 : 31))} onPlus={() => setT(x => (x < 31 ? x + 1 : 1))} /></View>
    <View style={{ gap: 6 }}><T w={6}>Dari amplop</T><PilihAmplop envs={envs} v={pilih} onChange={setE} /></View>
    <View style={{ flexDirection: 'row', gap: 10 }}>{id && <Tombol j="awas" t="Hapus" outer={{ flex: 1 }} onPress={hapus} />}<Tombol t="Simpan" outer={{ flex: 2 }} off={!n.trim() || !j} onPress={simpan} /></View></>;
}
