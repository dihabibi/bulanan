import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { daftarTagihan, jumlahHari, hariKe, bulanDari, namaBulan, ringkas } from '../data/uang.js';
import { api, net, useNet } from '../cloud/online';
import { atur, useStore } from '../store';
import { PALET, useC } from '../theme';
import { Amplop } from '../ui/amplop';
import { Dua, Garis, Gulir, Ikon, Judul, Kartu, Kembali, Muncul, Press, Saklar, Seg, Sub, T, Tombol, useApl } from '../ui/kit';
import { BelumSiap, PERAN } from './Bagikan';

const Isi = ({ ikon, t, k, children }) => <View style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 14 }}><Ikon n={ikon} /><View style={{ flex: 1, minWidth: 0 }}><T w={6} s={17} lh={1.25}>{t}</T><T s={14} k lh={1.3} numberOfLines={2}>{k}</T></View>{children}</View>;
const Menu = ({ on, ...p }) => <Pressable role="button" accessibilityLabel={`${p.t}. ${p.k}`} onPress={on}><Isi {...p}><Ikon n="kanan" s={18} /></Isi></Pressable>;
export const STATUS = { sinkron: 'Tersimpan online', mengirim: 'Menyimpan', offline: 'Tanpa internet, disimpan di HP dulu', gagal: 'Belum tersimpan online', '': 'Menyambungkan' };
export default function Lainnya() {
  const { st, buku, set } = useStore(), N = useNet(), { b, kini, buka, peran } = useApl(), punya = peran === 'semua', tg = daftarTagihan(st, b).filter(t => !t.lunas).length, R = ringkas(st, b, kini), habis = b < bulanDari(kini) || hariKe(kini) === jumlahHari(b);
  const kiri = [punya && ['bagi', 'amplop', `Bagi uang ${namaBulan(b)}`, 'Atur jatah tiap amplop'], ['tagihan', 'kalender', 'Tagihan rutin', tg ? `${tg} belum dibayar` : 'Tidak ada yang menunggu'], punya && ['bagikan', 'orang', 'Bagikan catatan', N.minta.length ? `${N.minta.length} permintaan baru` : N.orang.length ? `${N.orang.length} orang punya akses` : 'Orang lain minta izin dulu'], punya && habis && !R.tutup && R.jatah > 0 && ['tutup', 'simpan', `Tutup ${namaBulan(b)}`, 'Pindahkan sisa ke simpanan']].filter(Boolean);
  const kanan = [['akun', 'akun', N.sesi ? N.sesi.nama : 'Masuk dengan Google', N.sesi ? (buku ? STATUS[N.status] : N.galat ? 'Belum tersimpan online' : 'Menyiapkan catatan online') : 'Supaya catatanmu aman dan bisa dibuka di HP lain'], ['warna', 'warna', 'Tampilan', `Warna ${PALET[set.warna].n}`], ['kunci', 'gembok', 'Kunci aplikasi', set.kunci ? 'Menyala, memakai PIN' : 'Mati'], ['cadangan', 'unduh', 'Excel dan cadangan', 'Unduh atau pulihkan catatan']];
  const daftar = l => <Kartu>{l.map(([h, i, t, k], n) => <View key={h}>{n > 0 && <Garis />}<Menu ikon={i} t={t} k={k} on={() => buka(h, h === 'tutup' ? { b } : undefined)} /></View>)}</Kartu>;
  return <Gulir><Judul>Lainnya</Judul><Dua><Muncul>{daftar(kiri)}</Muncul><Muncul i={1}>{daftar(kanan)}</Muncul></Dua></Gulir>;
}

export function Warna() {
  const { set } = useStore(), C = useC();
  return <Gulir maks={760}><Kembali /><Judul>Tampilan</Judul><View role="radiogroup" aria-label="Warna" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{Object.entries(PALET).map(([k, p], i) => <Muncul key={k} i={i} style={{ flexGrow: 1, flexBasis: '44%' }}><Press role="radio" aria-checked={k === set.warna} accessibilityLabel={`Warna ${p.n}`} onPress={() => atur({ warna: k })} style={{ borderRadius: 20, borderWidth: 3, borderColor: k === set.warna ? C.tinta : 'transparent', backgroundColor: p.bg, padding: 14, gap: 12 }}><View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>{['pokok', 'anak', 'pribadi'].map(e => <Swatch key={e} w={p.env[e]} slip={p.slip} />)}</View><T w={6} c={p.tinta} style={{ textAlign: 'center' }}>{p.n}</T></Press></Muncul>)}</View>
    <Kartu><View style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><T w={6} s={17} lh={1.25}>Gelap mengikuti HP</T><T s={14} k lh={1.3}>Berganti ke warna Malam saat HP memakai mode gelap</T></View><Saklar on={set.gelap} l="Gelap mengikuti HP" onChange={gelap => atur({ gelap })} /></View></Kartu>
    <View style={{ gap: 8 }}><T w={6}>Gerakan</T><Seg label="Gerakan" v={set.gerak} onChange={gerak => atur({ gerak })} items={[['santai', 'Santai'], ['normal', 'Normal'], ['cepat', 'Cepat'], ['mati', 'Mati']]} /></View></Gulir>;
}
const Swatch = ({ w: [a, b], slip }) => <View style={{ width: 40, height: 40 }}><View style={{ position: 'absolute', left: 0, right: 0, top: 8, bottom: 0, borderRadius: 6, backgroundColor: b }} /><View style={{ position: 'absolute', left: 6, right: 6, top: 2, height: 20, borderRadius: 2, backgroundColor: slip }} /><View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 22, borderRadius: 6, backgroundColor: a }} /></View>;

export function Cadangan() {
  const { st, set, buku } = useStore(), A = useApl(), n = Object.keys(st.tx).length, punya = A.peran === 'semua', [yakin, setYakin] = useState(false);
  return <Gulir maks={640}><Kembali /><Judul>Excel dan cadangan</Judul>
    <Kartu><Menu ikon="unduh" t="Unduh sebagai Excel" k={`${n} catatan, bisa dibuka di Excel atau Google Sheets`} on={A.excel} />{punya && <><Garis /><Menu ikon="simpan" t="Simpan cadangan" k={set.cadangan ? `Terakhir ${new Date(set.cadangan).toLocaleDateString('id-ID')}` : 'Berkas yang bisa dipulihkan lagi ke sini'} on={A.cadangkan} /><Garis /><Menu ikon="lagi" t="Pulihkan cadangan" k="Isinya ditambahkan ke catatan yang sekarang" on={A.pulihkan} /></>}<Garis /><Menu ikon="lonceng" t="Pengingat harian" k="Masukkan ke kalender HP, tiap hari jam 20.00" on={A.ingatkan} /></Kartu>
    {punya && (yakin ? <View style={{ gap: 10 }}><T w={6}>{buku ? 'Semua catatan dihapus, juga yang online dan di HP lain.' : 'Semua catatan di perangkat ini dihapus.'} Simpan cadangan dulu kalau masih ragu.</T><View style={{ flexDirection: 'row', gap: 10 }}><Tombol j="lembut" t="Batal" outer={{ flex: 1 }} onPress={() => setYakin(false)} /><Tombol j="awas" t="Ya, hapus semua" outer={{ flex: 1 }} onPress={() => { setYakin(false); A.hapusSemua(); }} /></View></View> : n > 0 && <Tombol j="polos" ikon="hapus" t="Hapus semua catatan" onPress={() => setYakin(true)} />)}</Gulir>;
}

export function Akun() {
  const { buku } = useStore(), N = useNet(), C = useC(), { pesan, tutup } = useApl(), [yakin, setYakin] = useState(''), [sibuk, setSibuk] = useState(false), l = N.buku || (buku ? [buku] : []);
  if (!N.sesi) return <Gulir maks={640}><Kembali /><Judul>Masuk</Judul><T s={17} k>Catatanmu disimpan online, jadi aman kalau HP hilang, dan bisa dibuka di HP atau laptop lain. Catatan yang sudah ada di perangkat ini ikut terbawa.</T><Tombol t={N.sibuk ? 'Membuka Google' : 'Masuk dengan Google'} off={N.sibuk || N.sesi === undefined} onPress={() => net.google('akun')} /></Gulir>;
  const keluar = async paksa => { setSibuk(true); const ok = await net.keluar(paksa); setSibuk(false); if (!ok) return setYakin('keluar'); pesan({ t: 'Kamu sudah keluar' }); tutup(); };
  const pilih = async b => { setSibuk(true); try { if (b.peran === 'owner' || b.id !== (buku || {}).id) await net.bukaBuku(b); tutup(); } finally { setSibuk(false); } };
  return <Gulir maks={640}><Kembali /><View><Judul>{N.sesi.nama}</Judul><T k>{N.sesi.email}</T></View>
    {!buku && (N.galat || N.tanya) && <BelumSiap />}
    <View style={{ gap: 6 }}><Sub>Catatan yang bisa kamu buka</Sub><Kartu>{l.map((b, i) => <View key={b.id}>{i > 0 && <Garis />}<Pressable role="button" aria-current={buku && b.id === buku.id} disabled={sibuk} onPress={() => pilih(b)} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><T w={6} s={17} lh={1.25}>{b.peran === 'owner' ? 'Catatanku' : `Catatan ${b.nama}`}</T><T s={14} k lh={1.3}>{b.peran === 'owner' ? (buku && b.id === buku.id ? STATUS[N.status] : 'Punyamu sendiri') : PERAN[b.peran]}</T></View>{buku && b.id === buku.id && <Ikon n="cek" s={22} />}</Pressable></View>)}{!l.some(b => b.peran === 'owner') && <>{l.length > 0 && <Garis />}<Menu ikon="tambah" t="Mulai catatanku sendiri" k="Terpisah dari catatan yang dibagikan ke kamu" on={async () => { net.selesaiTamu(); if (await net.punyaku()) tutup(); }} /></>}</Kartu></View>
    {buku && buku.peran !== 'owner' && <Tombol j="lembut" t={`Berhenti melihat catatan ${buku.nama}`} off={sibuk} onPress={async () => { try { await api.tinggalkan(buku.id); await net.cek(); tutup(); } catch (e) { pesan({ t: e.message }); } }} />}
    {yakin === 'keluar' ? <View style={{ gap: 10 }}><T w={6} c={C.awas}>Masih ada catatan yang belum tersimpan online. Kalau keluar sekarang, catatan itu hilang.</T><View style={{ flexDirection: 'row', gap: 10 }}><Tombol j="lembut" t="Tunggu dulu" outer={{ flex: 1 }} onPress={() => setYakin('')} /><Tombol j="awas" t="Tetap keluar" outer={{ flex: 1 }} onPress={() => keluar(true)} /></View></View> : <Tombol j="lembut" t={sibuk ? 'Sebentar' : 'Keluar'} off={sibuk} onPress={() => keluar(false)} />}
    {l.some(b => b.peran === 'owner') && (yakin === 'hapus' ? <View style={{ gap: 10 }}><T w={6} c={C.awas}>Catatan online dan semua izin yang pernah kamu berikan dihapus selamanya.</T><View style={{ flexDirection: 'row', gap: 10 }}><Tombol j="lembut" t="Batal" outer={{ flex: 1 }} onPress={() => setYakin('')} /><Tombol j="awas" t="Hapus selamanya" outer={{ flex: 1 }} onPress={async () => { try { await net.hapusAkun(); pesan({ t: 'Catatan online sudah dihapus' }); tutup(); } catch (e) { pesan({ t: e.message }); } }} /></View></View> : <Tombol j="polos" t="Hapus catatan online" warna={C.awas} onPress={() => setYakin('hapus')} />)}</Gulir>;
}
