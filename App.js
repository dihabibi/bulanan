import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { FONTS, PALET, ThemeCtx, useC } from './src/theme';
import { ambil, atur, DRAF, Gerbang, muat, PESAN, ubah, useStore, useSumber } from './src/store';
import { AJAKAN, buangParam, IZIN, kosongkan, net, useNet } from './src/cloud/online';
import { bacaCadangan, bukaBulan, bulanDari, kembalikanSisa, KIND, namaBulan, rp, tgl, usulBulan } from './src/data/uang.js';
import { excel } from './src/data/xlsx.js';
import { bukaBerkas, pengingat, simpanBerkas } from './src/alat/berkas';
import { closeLayers, layerCount, openLayer } from './src/ui/back';
import { cfg, SPEED, wait } from './src/ui/cfg';
import { Apl, Beat, CLIP, Depth, hitungLayar, Ikon, Layar, LeaveCtx, Lembar, Mini, Page, Pesan, Reveal, Slide, T, web } from './src/ui/kit';
import Beranda, { PilihBulan } from './src/screens/Beranda';
import Riwayat, { UbahTx } from './src/screens/Riwayat';
import Rekap from './src/screens/Rekap';
import Lainnya, { Akun, Cadangan, Warna } from './src/screens/Lainnya';
import SatuAmplop, { Isi, Pindah, UbahAmplop } from './src/screens/SatuAmplop';
import Bagi, { BulanBaru, Tutup } from './src/screens/Bagi';
import Ceklis, { TempelCeklis, UbahCeklis } from './src/screens/Ceklis';
import Bagikan, { UbahOrang } from './src/screens/Bagikan';
import Foto, { HasilNota } from './src/screens/Foto';
import Suara from './src/screens/Suara';
import Kunci, { Terkunci } from './src/screens/Kunci';
import { Ajakan, Gabung, Masuk } from './src/screens/Awal';

// Halaman penuh, dan lembar bawah (punya judul)
const HALAMAN = { bagi: Bagi, bulanbaru: BulanBaru, tutup: Tutup, amplop: SatuAmplop, ubahamplop: UbahAmplop, tempelceklis: TempelCeklis, bagikan: Bagikan, foto: Foto, hasilnota: HasilNota, suara: Suara, akun: Akun, warna: Warna, cadangan: Cadangan, kunci: Kunci };
for (const k in HALAMAN) HALAMAN[k] = memo(HALAMAN[k]); // hanya digambar ulang kalau isinya memang berubah
const LEMBAR = { ubahtx: [UbahTx, 'Ubah catatan'], isi: [Isi, 'Ubah isi amplop'], pindah: [Pindah, 'Pindahkan jatah'], ubahceklis: [UbahCeklis, 'Ceklis bulanan'], ubahorang: [UbahOrang, 'Ubah izin'], pilihbulan: [PilihBulan, 'Pilih bulan'], gabung: [Gabung, 'Catatan di perangkat ini'] };
for (const k in LEMBAR) LEMBAR[k][0] = memo(LEMBAR[k][0]);
const TAB = [['beranda', 'amplop', 'Beranda', Beranda], ['ceklis', 'ceklis', 'Ceklis', Ceklis], ['riwayat', 'riwayat', 'Riwayat', Riwayat], ['rekap', 'rekap', 'Rekap', Rekap], ['lainnya', 'lainnya', 'Lainnya', Lainnya]].map(t => [...t.slice(0, 3), memo(t[3])]);
function PesanSingkat({ bawah }) { return <Pesan m={useSumber(PESAN)} bawah={bawah} />; }
const tenang = web && typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const [huruf, salah] = useFonts(FONTS), { siap } = useStore(); useEffect(() => { muat(); }, []);
  if ((!huruf && !salah) || !siap) return null;
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><Tema /></SafeAreaProvider></GestureHandlerRootView>;
}
function Tema() {
  const { set } = useStore(), sys = useColorScheme(), i = useSafeAreaInsets(), k = set.gelap && sys === 'dark' ? 'malam' : PALET[set.warna] ? set.warna : 'laut', C = PALET[k], [uk, setUk] = useState({ w: 0, h: 0 }); cfg.k = tenang && set.gerak === 'normal' ? 0 : SPEED[set.gerak] ?? 1;
  useEffect(() => { if (!web) return; document.body.style.backgroundColor = C.bg; document.documentElement.style.colorScheme = C.gelap ? 'dark' : 'light'; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = C.bg; }, [k]);
  // Safari di iPhone tidak mengecilkan halaman saat keyboard muncul, jadi tingginya diikuti sendiri supaya kolom tulis tetap kelihatan.
  useEffect(() => { const v = web && window.visualViewport; if (!v) return; const r = document.getElementById('root'), f = () => { const kb = window.innerHeight - v.height > 120; r.style.height = kb ? v.height + 'px' : ''; if (kb) window.scrollTo(0, 0); }; v.addEventListener('resize', f); v.addEventListener('scroll', f); return () => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f); }; }, []);
  return <ThemeCtx.Provider value={C}><StatusBar style={C.gelap ? 'light' : 'dark'} /><View style={[{ flex: 1, backgroundColor: C.bg, overflow: CLIP }, { paddingTop: i.top, paddingLeft: i.left, paddingRight: i.right, paddingBottom: web ? 0 : i.bottom }]}><View style={{ flex: 1 }} onLayout={e => { const { width: w, height: h } = e.nativeEvent.layout; setUk(q => (Math.abs(q.w - w) < 1 && Math.abs(q.h - h) < 1 ? q : { w, h })); }}>{uk.w > 0 && <Utama uk={uk} alas={web ? i.bottom : 0} />}</View></View></ThemeCtx.Provider>;
}

function Menu({ L, tab, ke, alas, titik }) { // bilah bawah di HP, bilah samping di tablet dan HP miring
  const C = useC(), isi = TAB.map(([k, i, t]) => { const on = k === tab; return <Pressable key={k} role="tab" aria-selected={on} accessibilityLabel={titik === k ? `${t}, ada yang baru` : t} onPress={() => ke(k)} style={{ flex: L.rel ? undefined : 1, width: L.rel ? 76 : undefined, minHeight: L.pendek ? 56 : 58, alignItems: 'center', justifyContent: 'center', gap: 2 }}><View style={{ width: 52, height: 30, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.lembut : 'transparent' }}><Ikon n={i} s={23} c={on ? C.tinta : C.pudar} />{titik === k && !on && <Beat style={{ position: 'absolute', top: 1, right: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: C.awas }} />}</View><T w={on ? 7 : 5} s={14} lh={1.2} c={on ? C.tinta : C.pudar}>{t}</T></Pressable>; });
  return L.rel ? <View role="tablist" aria-label="Menu" style={{ width: L.relW, backgroundColor: C.kertas, alignItems: 'center', paddingTop: L.pendek ? 6 : 24, gap: L.pendek ? 0 : 8 }}>{!L.pendek && <View style={{ marginBottom: 16 }}><Mini w="pokok" s={40} /></View>}{isi}</View> : <View role="tablist" aria-label="Menu" style={{ flexDirection: 'row', paddingHorizontal: 8, paddingTop: 4, paddingBottom: Math.max(6, alas), backgroundColor: C.kertas }}>{isi}</View>;
}

function Utama({ uk, alas }) {
  const S = useStore(), { st, buku, set } = S, N = useNet(), C = useC(), [kini, setKini] = useState(tgl()), kb = bulanDari(kini), [b, setB] = useState(kb), [tab, setTab] = useState('beranda'), [hal, setHal] = useState([]), [baru, setBaru] = useState(null), [ajak, setAjak] = useState(AJAKAN ? 1 : 0), [kunci, setKunci] = useState(!!set.kunci), k = useRef(0), pernah = useRef(new Set(['beranda']));
  const L = useMemo(() => hitungLayar(uk.w, uk.h), [uk]), LP = useMemo(() => hitungLayar(uk.w, uk.h, true), [uk]), peran = !buku || buku.peran === 'owner' ? 'semua' : buku.peran === 'catat' ? 'catat' : 'tidak', aku = N.sesi ? N.sesi.nama : '', buka1 = hal.filter(p => !p.pergi), A = useRef({}), Z = useRef({}); pernah.current.add(tab); Z.current = { b, tab, kini, kb, peran, aku };

  /* ---------- Halaman bertumpuk ---------- */
  const shut = useCallback(cepat => { setHal(l => { const i = l.map(p => !p.pergi).lastIndexOf(true); return cepat ? l.filter((_, j) => j !== i) : l.map((p, j) => (j === i ? { ...p, pergi: true } : p)); }); if (!cepat) wait(330, () => setHal(l => l.filter(p => !p.pergi))); }, []);
  const buka = useCallback((id, props, asal) => { PESAN.atur(null); setHal(l => (l.some(p => p.id === id && !p.pergi) ? l : [...l, { id, props, asal, k: ++k.current }])); openLayer(shut); }, []);
  const ganti = useCallback((id, props) => { const n = ++k.current; setHal(l => [...l, { id, props, k: n, pudar: true }]); wait(420, () => setHal(l => l.filter((p, i) => p.k === n || i !== l.findIndex(q => q.k === n) - 1))); }, []); // yang lama dibuang setelah yang baru menutupinya
  const tutup = useCallback((n = 1) => closeLayers(n), []), kosongDua = useCallback(() => closeLayers(layerCount()), []);
  const pesan = useCallback(m => PESAN.atur(m && { ...m, aksi: m.aksi || (m.lihat ? { t: 'Lihat', f: () => A.current.buka(m.lihat) } : null) }), []);

  /* ---------- Yang bisa dilakukan dari mana saja ---------- */
  // Dibuat sekali. Nilai terbaru dibaca lewat Z, jadi perubahan kecil tidak menggambar ulang semua layar.
  const aksi = useMemo(() => {
  const catat = (list, jeda) => {
    if (!list.length) return; const { b, tab, peran, aku } = Z.current; const l = peran === 'catat' ? list.map(t => ({ ...t, oleh: aku.split(' ').slice(0, 2).join(' ') })) : list, dulu = ubah(s => ({ ...s, tx: { ...s.tx, ...Object.fromEntries(l.map(t => [t.id, t])) } })), bl = [...new Set(l.map(t => bulanDari(t.d)))]; if (bl.length === 1 && bl[0] !== b) setB(bl[0]); if (tab !== 'beranda') setTab('beranda');
    setBaru({ k: ++k.current + ':', list: l, dulu, jeda }); pesan({ t: l.length > 1 ? `${l.length} catatan tersimpan, ${rp(l.reduce((a, t) => a + t.j, 0))}` : `${l[0].n} ${rp(l[0].j)} tersimpan`, aksi: { t: 'Batalkan', f: () => ubah(s => { const tx = { ...s.tx }; l.forEach(t => delete tx[t.id]); return { ...s, tx }; }) } });
  };
  const bulanBaru = () => { const { st } = ambil(), { kb } = Z.current, u = usulBulan(st, kb); setB(kb); buka(u.dari ? 'bulanbaru' : 'bagi'); }, coba = f => async () => { try { await f(); } catch (e) { pesan({ t: 'Berkasnya belum bisa dibuat. Coba lagi.' }); } };
  return {
    setB, tab: x => { setTab(x); PESAN.atur(null); }, buka, ganti, tutup, kosongDua, pesan, setDraf: DRAF.atur, catat, bulanBaru, bisaUbah: (t, { peran, aku } = Z.current) => (peran === 'semua' ? t.c !== 'tutup' && !!ambil().st.tx[t.id] : peran === 'catat' && !!t.oleh && t.oleh === aku.split(' ').slice(0, 2).join(' ')),
    bukaLagi: x => { const dulu = ubah(s => bukaBulan(s, x)); pesan({ t: `${namaBulan(x)} dibuka lagi`, aksi: { t: 'Batalkan', f: () => ubah(() => dulu) } }); },
    excel: coba(async () => { await simpanBerkas(`bulanan-${Z.current.kini}.xlsx`, excel(ambil().st, Z.current.kini), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); pesan({ t: 'Berkas Excel dibuat. Cek folder unduhan.' }); }),
    cadangkan: coba(async () => { await simpanBerkas(`bulanan-cadangan-${Z.current.kini}.json`, JSON.stringify({ app: 'bulanan', v: 1, at: new Date().toISOString(), data: ambil().st }), 'application/json'); atur({ cadangan: Date.now() }); pesan({ t: 'Cadangan dibuat. Cek folder unduhan.' }); }),
    ingatkan: coba(async () => { await simpanBerkas('pengingat-bulanan.ics', pengingat(20, 0), 'text/calendar'); pesan({ t: 'Buka berkasnya untuk memasukkan pengingat ke kalender.' }); }),
    pulihkan: async () => { try { const t = await bukaBerkas(); if (t == null) return; const c = bacaCadangan(t); if (!c) return pesan({ t: 'Berkas ini bukan cadangan Bulanan.' }); const dulu = ubah(s => Object.fromEntries(KIND.map(x => [x, { ...s[x], ...c[x] }]))); kosongDua(); pesan({ t: `${Object.keys(c.tx).length} catatan dipulihkan`, aksi: { t: 'Batalkan', f: () => ubah(() => dulu) } }); } catch { pesan({ t: 'Berkasnya tidak bisa dibaca.' }); } },
    hapusSemua: () => { const dulu = kosongkan(); kosongDua(); setTab('beranda'); setB(Z.current.kb); pesan({ t: 'Semua catatan dihapus', aksi: { t: 'Batalkan', f: () => ubah(() => dulu) } }); },
  };
  }, []);
  const apl = useMemo(() => ({ ...aksi, b, kini, peran, aku }), [aksi, b, kini, peran, aku]); A.current = apl;

  /* ---------- Kejadian ---------- */
  useEffect(() => { net.mulai(m => A.current.pesan(m)); }, []);
  useEffect(() => { let t0 = 0; const cek = () => setKini(q => { const n = tgl(); if (n !== q) setB(x => (x === bulanDari(q) ? bulanDari(n) : x)); return n; }), j = setInterval(cek, 30000), s = AppState.addEventListener('change', a => { if (a !== 'active') { t0 = t0 || Date.now(); return; } if (t0 && Date.now() - t0 > 60000 && ambil().set.kunci) setKunci(true); t0 = 0; cek(); }); return () => { clearInterval(j); s.remove(); }; }, []);
  useEffect(() => { if (S.rusak) pesan({ t: 'Penyimpanan di perangkat ini penuh. Perubahan terakhir belum tersimpan.' }); }, [S.rusak]);
  // Catatan lama yang sisa bulannya terlanjur dikumpulkan ke Simpanan pribadi. Ditunggu sampai sinkron, supaya yang dibetulkan isi terbaru.
  useEffect(() => { if (peran !== 'semua' || (buku && N.status !== 'sinkron')) return; const n = kembalikanSisa(ambil().st); if (n === ambil().st) return; ubah(() => n); pesan({ t: 'Sisa bulan lalu sudah dikembalikan ke kategorinya masing-masing' }); }, [st.bulan, buku, peran, N.status]);
  useEffect(() => { if (N.tanya) buka('gabung', { n: N.tanya.n }); }, [N.tanya]);
  // Pulang dari Google: kembali ke halaman tempat tombol login tadi ditekan
  useEffect(() => { if (!N.pulang || ajak) return; const ke = N.pulang; net.sudahPulang(); if (ke === 'bagikan') buka('bagikan'); else if (ke === 'akun') setTab('lainnya'); }, [N.pulang]);
  // Dari email "ada yang minta akses": langsung ke tempat menjawabnya. Belum masuk: masuk dulu, alamatnya ikut dibawa pulang.
  const izin = useRef(IZIN); useEffect(() => { if (!izin.current || N.sesi === undefined || ajak) return; if (!N.sesi) { if (set.masuk) { izin.current = null; buka('akun'); } return; } if (buku && buku.peran === 'owner') { izin.current = null; buangParam('izin'); buka('bagikan'); } else if (buku && N.buku) { const p = N.buku.find(x => x.peran === 'owner'); if (p) net.bukaBuku(p); } }, [N.sesi, buku, N.buku, ajak, set.masuk]);
  // Bulan yang belum dimulai ditawarkan sekali saja. Kalau sudah masuk, tunggu sinkron dulu: mungkin sudah dimulai di HP lain.
  const siapTawar = set.masuk && !ajak && !kunci && peran === 'semua' && !N.tanya && !izin.current && N.sesi !== undefined && (N.sesi ? !!buku && ['sinkron', 'offline', 'gagal'].includes(N.status) : true), sudah = useMemo(() => Object.values(st.jatah).some(x => x.b === kb), [st.jatah, kb]);
  useEffect(() => { if (!siapTawar || sudah || set.tawar === kb || buka1.length) return; const t = setTimeout(() => { atur({ tawar: kb }); A.current.bulanBaru(); }, 1100); return () => clearTimeout(t); }, [siapTawar, sudah, set.tawar, kb, buka1.length]);

  const adaHalaman = buka1.some(p => HALAMAN[p.id]), idx = x => TAB.findIndex(t => t[0] === x), awal = !set.masuk && !ajak && !buku, bawah = buka1.length ? 24 + alas : tab === 'beranda' && peran !== 'tidak' ? (L.rel ? 96 : 146 + alas) : L.rel ? 24 : 82 + alas;
  if (ajak || awal) return <Apl.Provider value={apl}><Layar.Provider value={LP}>{ajak ? <Ajakan pesan={pesan} onSelesai={() => { buangParam('ajakan'); net.selesaiTamu(); setAjak(0); atur({ masuk: true }); }} /> : <Masuk />}<PesanSingkat bawah={24 + alas} />{kunci && <Terkunci onBuka={() => setKunci(false)} />}</Layar.Provider></Apl.Provider>;
  return (
    <Apl.Provider value={apl}>
      <Depth on={adaHalaman} style={{ flex: 1, flexDirection: L.rel ? 'row' : 'column' }} aria-hidden={buka1.length > 0}>
        <Layar.Provider value={L}>
          {L.rel && <Menu L={L} tab={tab} ke={apl.tab} titik={N.minta.length && peran === 'semua' ? 'lainnya' : null} />}
          <View style={{ flex: 1, minWidth: 0 }}>{TAB.map(([x, , , Isi]) => pernah.current.has(x) && <Page key={x} on={tab === x} side={Math.sign(idx(x) - idx(tab))} vertical={L.rel}><Gerbang on={tab === x}><Isi baru={x === 'beranda' ? baru : undefined} /></Gerbang></Page>)}{N.memuat && <View style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 12 }]}><ActivityIndicator color={C.aksi} /><T k>Membuka catatan</T></View>}</View>
          {!L.rel && <Menu L={L} tab={tab} ke={apl.tab} alas={alas} titik={N.minta.length && peran === 'semua' ? 'lainnya' : null} />}
        </Layar.Provider>
      </Depth>
      <Layar.Provider value={LP}>{hal.map((p, i) => {
        const Isi = HALAMAN[p.id], z = 20 + i; if (!Isi) { const [Lb, judul] = LEMBAR[p.id]; return <LeaveCtx.Provider key={p.k} value={!!p.pergi}><View pointerEvents={p.pergi ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, { zIndex: z, overflow: CLIP }]}><Lembar judul={judul}><Lb {...p.props} tutup={tutup} /></Lembar></View></LeaveCtx.Provider>; }
        const e = p.id === 'amplop' && st.env[p.props.id], warna = e ? (C.env[e.w] || C.env.jingga)[1] : C.bg, isi = <Isi {...p.props} />;
        return e ? <Reveal key={p.k} origin={p.asal} size={{ w: LP.w, h: LP.h }} color={warna} closing={p.pergi} z={z}>{isi}</Reveal> : <LeaveCtx.Provider key={p.k} value={!!p.pergi}><View pointerEvents={p.pergi ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, { zIndex: z, overflow: CLIP }]}><Slide style={[StyleSheet.absoluteFill, { backgroundColor: warna }]}>{isi}</Slide></View></LeaveCtx.Provider>;
      })}</Layar.Provider>
      <PesanSingkat bawah={bawah} />
      {kunci && set.kunci && <Layar.Provider value={LP}><Terkunci onBuka={() => setKunci(false)} /></Layar.Provider>}
    </Apl.Provider>
  );
}
