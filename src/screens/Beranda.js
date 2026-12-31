import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, ReduceMotion } from 'react-native-reanimated';
import { baca, jadiTx } from '../data/catat.js';
import { bulanDari, bulanLain, MASUK, namaBulan, namaTgl, ringkas, rp, terbaru, txDi, usulBulan } from '../data/uang.js';
import { bisaBaca } from '../alat/ocr';
import { bisaSuara } from '../alat/suara';
import { useNet } from '../cloud/online';
import { useStore } from '../store';
import { IO, useC } from '../theme';
import { Amplop, IsiAmplop } from '../ui/amplop';
import { BarisPilih, BarisTx } from '../ui/baris';
import { cfg, wait } from '../ui/cfg';
import { Beat, Grow, Gulir, Hitung, Ikon, IkonBtn, ke, polos, Press, Rise, Sub, T, Tombol, ukur, useApl, useLayar, web } from '../ui/kit';
import { Grafik, useBanding } from './Rekap';

const TERBANG = 620;
function Kertas({ x, d }) { // selembar catatan yang terbang ke amplopnya
  const C = useC(), v = useSharedValue(0); useEffect(() => { v.value = withDelay(d * cfg.k, ke(1, TERBANG, IO), ReduceMotion.Never); }, []);
  const a = useAnimatedStyle(() => { const t = v.value; return { opacity: t === 0 ? 0 : t > 0.92 ? (1 - t) * 12 : 1, transform: [{ translateX: x.dari.x + (x.ke.x - x.dari.x) * t }, { translateY: x.dari.y + (x.ke.y - x.dari.y) * (1 - (1 - t) * (1 - t)) - 60 * Math.sin(Math.PI * t) }, { rotate: `${-14 + 14 * t}deg` }, { scale: 1.15 - 0.35 * t }] }; });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -32, top: -20, width: 64, height: 40, borderRadius: 3, backgroundColor: C.slip, paddingHorizontal: 9, justifyContent: 'center', gap: 5, boxShadow: '0 8px 20px rgba(20,28,90,0.22)' }, a]}>{[1, 0.6].map(w => <View key={w} style={{ height: 3, borderRadius: 2, width: `${w * 100}%`, backgroundColor: C.slipG }} />)}</Animated.View>;
}

export default function Beranda({ baru }) {
  const { st, buku } = useStore(), net = useNet(), L = useLayar(), C = useC(), A = useApl(), { b, kini, buka, peran } = A, kb = bulanDari(kini), wadah = useRef(null), refs = useRef({}), gulir = useRef(null);
  const [tahan, setTahan] = useState(null), [kertas, setKertas] = useState([]), R0 = useMemo(() => ringkas(st, b, kini), [st, b, kini]), R = tahan || R0;
  useEffect(() => { // catatan baru: kertasnya terbang dulu, baru angkanya berkurang
    if (!baru) return; const ids = [...new Set(baru.list.map(t => t.e))].filter(e => refs.current[e]); if (!ids.length || !cfg.k) return; setTahan(ringkas(baru.dulu, b, kini)); gulir.current && gulir.current.scrollTo({ y: 0, animated: true });
    const t0 = wait(baru.jeda || 60, () => ukur(wadah, o => { if (!o) return setTahan(null); const l = []; let n = 0; ids.forEach((e, i) => ukur(refs.current[e], q => { if (q) l.push({ k: baru.k + e, dari: { x: o.w * 0.5, y: o.h - 40 }, ke: { x: q.x - o.x + q.w / 2, y: q.y - o.y + q.h * 0.34 }, i }); if (++n === ids.length) setKertas(l); })); }));
    const t1 = wait((baru.jeda || 60) + TERBANG + ids.length * 70 - 90, () => setTahan(null)), t2 = wait((baru.jeda || 60) + TERBANG + ids.length * 70 + 260, () => setKertas([])); return () => { clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); setTahan(null); };
  }, [baru && baru.k]);
  const empat = L.iw >= 640 || L.pendek, kol = empat ? 4 : 2, sela = L.iw >= 500 ? (L.pendek ? 12 : 16) : 12, isi = L.iw - L.pad * 2 - (L.lebar ? 360 : 0), lebar = Math.floor((isi - sela * (kol - 1)) / kol);
  const akhir = useMemo(() => txDi(st, b).filter(t => t.e !== MASUK).sort(terbaru).slice(0, L.h > 1000 ? 8 : 6), [st, b, L.h]), lewat = R.envs.find(e => e.lewat), lalu = b < kb, punya = peran === 'semua', u = useMemo(() => (b === kb && !R0.mulai ? usulBulan(st, b) : null), [st, b, R0.mulai]), bd = useBanding();
  const kartu = punya && u && <Rise d={80} style={{ backgroundColor: C.aksi, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}><View style={{ flex: 1, minWidth: 170 }}><T w={7} s={18} c={C.aksiT}>{u.dari ? `${namaBulan(b)} sudah mulai` : 'Mulai dengan membagi uangmu'}</T><T s={15} c={C.aksiT}>{u.dari ? `Kategori dan jatah ${namaBulan(u.dari)} dipakai lagi.` : 'Isi uang masuk bulan ini, lalu bagi ke amplop.'}</T></View><Tombol kecil t={u.dari ? 'Lihat' : 'Bagi uang'} latar={C.aksiT} warna={C.aksi} onPress={() => (u.dari ? A.bulanBaru() : buka('bagi'))} /></Rise>;
  const terakhir = <View style={{ gap: 2 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Sub>Terakhir dicatat</Sub>{akhir.length > 0 && <Pressable role="button" onPress={() => A.tab('riwayat')} style={{ minHeight: 44, justifyContent: 'center' }}><T w={6} c={C.aksi}>Lihat semua</T></Pressable>}</View>{akhir.length ? <View role="list">{akhir.map((t, i) => <BarisTx key={t.id} t={t} i={i} akhir={i === akhir.length - 1} />)}</View> : <T k style={{ paddingVertical: 8 }}>{peran === 'tidak' ? 'Belum ada catatan bulan ini.' : 'Belum ada. Ketik di bawah, misalnya “susu 45rb”.'}</T>}</View>;
  return (
    <View ref={wadah} collapsable={false} style={{ flex: 1 }}>
      <ScrollView ref={gulir} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: L.pad, paddingTop: L.pendek ? 8 : L.iw >= 500 ? 28 : 12, paddingBottom: 20, flexDirection: 'row', gap: 40 }}>
        <View style={{ flex: 1, minWidth: 0, gap: L.pendek ? 10 : L.iw >= 500 ? 26 : 18 }}>
          <View style={{ gap: L.pendek ? 2 : 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Press onPress={() => buka('pilihbulan')} accessibilityLabel={`${namaBulan(b, true)}, ganti bulan`} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}><T w={6} s={17}>{namaBulan(b, true)}</T><Ikon n="bawah" s={18} /></Press>
              {punya ? <IkonBtn n="orang" s={22} latar={C.kertas} l={net.minta.length ? `Bagikan catatan, ${net.minta.length} permintaan baru` : 'Bagikan catatan'} onPress={() => buka('bagikan')}>{net.minta.length > 0 && <Beat style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: C.awas, alignItems: 'center', justifyContent: 'center' }}><T w={7} s={13} lh={1.1} c={C.bg}>{net.minta.length}</T></Beat>}</IkonBtn>
                : <Press onPress={() => buka('akun')} accessibilityLabel={`Catatan ${buku.nama}, ganti catatan`} style={{ minHeight: 44, borderRadius: 14, paddingHorizontal: 14, backgroundColor: C.kertas, flexDirection: 'row', alignItems: 'center', gap: 6 }}><T w={6} s={15} numberOfLines={1}>Catatan {buku.nama.split(' ')[0]}</T><Ikon n="bawah" s={16} /></Press>}
            </View>
            <T accessibilityRole="header" aria-level={1} w={7} s={L.pendek ? 28 : Math.max(29, Math.min(46, L.iw * 0.088))}>{lalu ? `${namaBulan(b)} ${R.sisa < 0 ? 'lewat' : 'tersisa'} ` : 'Sisa '}<Hitung n={lalu ? Math.abs(R.sisa) : R.sisa} w={7} s={L.pendek ? 28 : Math.max(29, Math.min(46, L.iw * 0.088))} c={R.sisa < 0 ? C.awas : C.tinta} />{lalu ? '' : ` untuk ${R.hari} hari`}</T>
            <T k>{lalu ? `Terpakai ${rp(R.pakai)} dari ${rp(R.jatah)}.` : R.sisa > 0 ? `Kira-kira aman ${rp(R.sehari)} sehari. ${R.hariIni ? `Hari ini terpakai ${rp(R.hariIni)}.` : 'Hari ini belum ada pengeluaran.'}` : R.jatah > 0 ? 'Uang belanja bulan ini sudah habis.' : 'Jatah bulan ini belum diisi.'}</T>
          </View>
          {kartu}
          {lewat && punya && !lalu && <Rise d={60} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 9, paddingLeft: 16, borderRadius: 16, backgroundColor: C.awasL }}><T w={6} lh={1.3} c={C.awas} style={{ flex: 1 }}>{lewat.n} lewat {rp(-lewat.sisa)}</T><Tombol kecil t="Tutup" latar={C.awas} warna={C.bg} onPress={() => { const s = R.belanja.filter(e => e.id !== lewat.id).sort((a, z) => z.sisa - a.sisa)[0]; buka('pindah', { dari: s && s.id, ke: lewat.id, j: -lewat.sisa }); }} accessibilityLabel={`Tutup kekurangan ${lewat.n} dari amplop lain`} /></Rise>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sela }}>{R.envs.map((e, i) => <Rise key={e.id} d={i * 70} y={34} ms={620}><Press ref={r => { refs.current[e.id] = r; }} accessibilityLabel={`${e.n}, ${e.simpan ? 'terkumpul' : e.lewat ? 'lewat' : 'sisa'} ${rp(Math.abs(e.sisa))} dari ${rp(e.jatah)}`} onPress={() => ukur(refs.current[e.id], o => buka('amplop', { id: e.id }, o && { x: o.x + o.w / 2, y: o.y + o.h * 0.65, r: o.w * 0.4 }))}><Amplop w={e.w} f={e.isi} lebar={lebar} d={300 + i * 90}><IsiAmplop e={e} lebar={lebar} /></Amplop></Press></Rise>)}</View>
          {L.iw >= 640 && L.h >= 560 && R.jatah > 0 && <Rise d={240} style={{ backgroundColor: C.kertas, borderRadius: 20, padding: 18, paddingHorizontal: 20, flexDirection: 'row', gap: 24, alignItems: 'center' }}><View style={{ flex: 7 }}><Grafik lebar={((isi - 64) * 7) / 11} hari={null} /></View><View style={{ flex: 4, gap: 8 }}><T w={7} s={17} lh={1.25}>{bd.kalimat}</T><Pressable role="button" onPress={() => A.tab('rekap')} style={{ minHeight: 44, justifyContent: 'center' }}><T w={6} c={C.aksi}>Lihat rekap</T></Pressable></View></Rise>}
          {!L.lebar && terakhir}
        </View>
        {L.lebar && <View style={{ width: 320 }}>{terakhir}</View>}
      </ScrollView>
      {peran !== 'tidak' && <Dok />}
      {kertas.map(x => <Kertas key={x.k} x={x} d={x.i * 70} />)}
    </View>
  );
}

/* ---------- Mencatat cepat ---------- */
function Dok() {
  const { st } = useStore(), L = useLayar(), C = useC(), { b, kini, buka, catat, draf, setDraf } = useApl(), [ganti, setGanti] = useState({}), inp = useRef(null), list = useMemo(() => baca(st, draf.t, kini).map(x => ({ ...x, e: ganti[x.k] || x.e, ket: x.d !== kini ? namaTgl(x.d) : null })), [draf.t, st, ganti, kini]), isi = !!draf.t.trim();
  const simpan = () => { if (!list.length) return; inp.current && inp.current.blur(); catat(jadiTx(list, draf.c)); setDraf({ t: '', c: 'tulis' }); setGanti({}); };
  return (
    <View style={{ paddingHorizontal: L.iw >= 500 ? L.pad : 14, paddingRight: L.lebar ? 392 : L.iw >= 500 ? L.pad : 14, paddingBottom: L.iw >= 500 && !L.pendek ? 20 : 10, width: '100%', maxWidth: L.iw >= 760 ? undefined : 824, alignSelf: 'center' }}>
      <View style={{ backgroundColor: C.kertas, borderRadius: 22, boxShadow: '0 6px 26px rgba(20,28,90,0.16)' }}>
        {isi && <Grow at="bottom" from={0.94} style={{ paddingHorizontal: 16, paddingTop: 10 }}>
          {list.length ? <><ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: Math.max(118, Math.min(300, L.h - (L.pendek ? 200 : 250))) }}>{list.map((x, i) => <BarisPilih key={x.k + i} x={x} akhir={i === list.length - 1} onAmplop={e => setGanti(g => ({ ...g, [x.k]: e }))} />)}</ScrollView><Tombol t={list.length > 1 ? `Simpan ${list.length} catatan` : 'Simpan catatan'} onPress={simpan} outer={{ marginTop: 10, marginBottom: 6 }} /></> : <T k style={{ paddingVertical: 8 }}>Tambahkan harganya, misalnya 45rb.</T>}
        </Grow>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 60, paddingLeft: 18, paddingRight: 6 }}>
          <TextInput ref={inp} accessibilityLabel="Tulis pengeluaran" placeholder="Misalnya susu 45rb" placeholderTextColor={C.pudar} value={draf.t} onChangeText={t => setDraf({ t, c: t ? draf.c : 'tulis' })} onSubmitEditing={simpan} submitBehavior="submit" enterKeyHint="done" returnKeyType="done" autoComplete="off" autoCorrect={false} selectionColor={C.aksi} style={[{ flex: 1, minWidth: 0, height: 58, padding: 0, fontFamily: 'G4', fontSize: 17, color: C.tinta }, polos]} />
          {isi ? <IkonBtn n="tutup" s={22} l="Hapus tulisan" onPress={() => { setDraf({ t: '', c: 'tulis' }); setGanti({}); }} style={{ width: 48, height: 48 }} /> : <>{(bisaSuara || web) && <IkonBtn n="mik" l="Catat lewat suara" onPress={() => buka('suara')} style={{ width: 48, height: 48 }} />}{bisaBaca && <IkonBtn n="kamera" l="Foto nota" c={C.aksiT} latar={C.aksi} onPress={() => buka('foto')} style={{ width: 48, height: 48, borderRadius: 16 }} />}</>}
        </View>
      </View>
    </View>
  );
}

/* ---------- Pilih bulan ---------- */
export function PilihBulan() {
  const { st } = useStore(), C = useC(), { b, setB, kini, tutup, buka, peran } = useApl(), kb = bulanDari(kini), l = [...new Set([bulanLain(kb, 0), ...Object.values(st.jatah).map(j => j.b), ...Object.values(st.tx).map(t => bulanDari(t.d))])].sort().reverse();
  return <><View style={{ backgroundColor: C.kertas, borderRadius: 18, paddingHorizontal: 16 }}>{l.map((x, i) => { const r = ringkas(st, x, kini); return <Pressable key={x} role="button" aria-current={x === b} onPress={() => { setB(x); tutup(); }} style={{ minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i < l.length - 1 ? 1 : 0, borderBottomColor: C.garis }}><View style={{ flex: 1 }}><T w={6} s={17} lh={1.25}>{namaBulan(x, true)}</T><T s={14} k>{x === kb ? 'Bulan ini' : r.tutup ? 'Sudah ditutup' : r.sisa < 0 ? `Lewat ${rp(-r.sisa)}` : `Sisa ${rp(r.sisa)}`}</T></View>{x === b && <Ikon n="cek" s={22} />}</Pressable>; })}</View>{peran === 'semua' && <Tombol j="lembut" t={`Bagi uang ${namaBulan(b)}`} onPress={() => { tutup(); wait(360, () => buka('bagi')); }} />}</>;
}
