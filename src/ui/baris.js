// Potongan yang dipakai banyak layar: baris catatan, dan baris yang amplopnya bisa diganti.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { angka, MASUK, namaTgl, semuaEnv } from '../data/uang.js';
import { useC } from '../theme';
import { useStore } from '../store';
import { Garis, Ikon, Mini, PilihAmplop, Press, Rise, T, useApl } from './kit';

export const CARA = { tulis: 'ditulis', suara: 'lewat suara', foto: 'foto nota', tagihan: 'tagihan rutin', gaji: 'uang masuk', tutup: 'dari tutup bulan' };
export function BarisTx({ t, tgl, akhir, i = 0 }) {
  const { st } = useStore(), { buka, bisaUbah, kini } = useApl(), C = useC(), e = st.env[t.e], masuk = t.e === MASUK, ket = [tgl ? (t.d === kini ? 'Hari ini' : namaTgl(t.d)) : masuk ? 'Uang masuk' : e ? e.n : 'Amplop lama', t.oleh ? 'oleh ' + t.oleh : t.c === 'gaji' ? null : CARA[t.c]].filter(Boolean).join(', ');
  const isi = <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, borderBottomWidth: akhir ? 0 : 1, borderBottomColor: C.garis }}>{masuk ? <View style={{ width: 32, height: 25, alignItems: 'center', justifyContent: 'center' }}><Ikon n="simpan" s={24} /></View> : <Mini w={e ? e.w : 'jingga'} />}<View style={{ flex: 1, minWidth: 0 }}><T w={6} lh={1.25} numberOfLines={1}>{t.n}</T><T s={14} k lh={1.3} numberOfLines={1}>{ket}</T></View><T w={7}>{masuk ? '+' : ''}{angka(t.j)}</T></View>;
  return <Rise d={Math.min(i, 8) * 35} y={12} ms={440} role="listitem">{bisaUbah(t) ? <Pressable role="button" accessibilityLabel={`${t.n}, ${angka(t.j)} rupiah, ${ket}. Ubah`} onPress={() => buka('ubahtx', { id: t.id })}>{isi}</Pressable> : isi}</Rise>;
}
// Satu hasil bacaan: nama, harga, dan amplopnya. Ketuk amplopnya untuk mengganti.
export function BarisPilih({ x, onAmplop, akhir, i = 0, nama, harga }) {
  const { st } = useStore(), C = useC(), [buka, setBuka] = useState(false), envs = semuaEnv(st), e = st.env[x.e], [a] = (e && C.env[e.w]) || C.env.jingga, masuk = x.e === MASUK;
  return <Rise d={i * 45} y={14} ms={440} style={{ borderBottomWidth: akhir ? 0 : 1, borderBottomColor: C.garis, paddingVertical: 6, gap: 6 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>{nama || <View style={{ flex: 1, minWidth: 0 }}><T w={6} lh={1.25}>{x.n}</T>{x.ket && <T s={14} k lh={1.25}>{x.ket}</T>}</View>}{harga || <T w={7}>{angka(x.j)}</T>}
      {masuk ? <View style={{ width: 102, minHeight: 44, borderRadius: 12, backgroundColor: C.lembut, alignItems: 'center', justifyContent: 'center' }}><T w={6} s={15}>Uang masuk</T></View> : <Press accessibilityLabel={`Ganti amplop ${x.n}, sekarang ${e ? e.n : 'belum dipilih'}`} aria-expanded={buka} onPress={() => setBuka(b => !b)} style={{ width: 102, minHeight: 44, borderRadius: 12, paddingLeft: 12, paddingRight: 6, backgroundColor: a, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T w={6} s={e && e.n.length > 10 ? 14 : 15.5} lh={1.15} c={C.at} numberOfLines={2} style={{ flex: 1 }}>{e ? e.n : 'Pilih'}</T><Ikon n="bawah" s={16} c={C.at} /></Press>}</View>
    {buka && <Rise y={-8} ms={300} style={{ paddingBottom: 6 }}><PilihAmplop envs={envs} v={x.e} onChange={id => { onAmplop(id); setBuka(false); }} /></Rise>}
  </Rise>;
}
export { Garis };
