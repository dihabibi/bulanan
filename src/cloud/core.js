// Pintu ke Supabase: login Google, ambil dan kirim baris, permintaan izin, kabar langsung. Izinnya dijaga database, bukan di sini.
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { SITUS, SUPABASE_KEY, SUPABASE_URL } from './config';
import { stamp } from './sync';

const web = Platform.OS === 'web' && typeof window !== 'undefined';
const ASAL = 'bulanan:asal', AKUN = 'bulanan:akun';

/* ---------- Pesan kesalahan ---------- */
// kind: 'offline' | 'login' | 'izin' | 'data' | 'link' | 'belum' | 'lain'. Dipakai sync.js untuk memutuskan coba lagi atau berhenti.
function kindOf(e, status) {
  const m = String((e && e.message) || e || ''), c = String((e && e.code) || ''), s = status || (e && e.status) || 0;
  if (/failed to fetch|network request failed|fetch failed|networkerror|load failed|network connection was lost|abort/i.test(m) || (e && e.name === 'AuthRetryableFetchError' && !s)) return 'offline';
  if (s === 401 || /^PGRST30/.test(c) || c === '28000' || /session.*(missing|expired|not found)|refresh token|jwt/i.test(m)) return 'login';
  if (c === 'PGRST202' || c === 'PGRST205' || c === '42P01' || c === '42883') return 'belum'; // supabase/bulanan.sql belum dijalankan
  if (e && e.hint === 'link') return 'link';
  if (c === '42501' || s === 403) return 'izin';
  if (c === 'P0001' || /^2[23]/.test(c) || /^54/.test(c) || s === 413) return 'data';
  return 'lain';
}
const BAWAAN = /permission denied|row-level security|violates|invalid input|null value/i; // kalimat Postgres, bukan dari fungsi kita
export function bilang(e, status) {
  const m = String((e && e.message) || e || ''), c = String((e && e.code) || ''), k = kindOf(e, status), d = (e && e.details) || {};
  if (/signup/i.test(m + ' ' + (d.code || ''))) return 'Pendaftaran akun baru sedang ditutup.';
  if (/access_denied/i.test(m + ' ' + (d.error || ''))) return 'Login dibatalkan.';
  if (/code verifier|pkce|auth code|flow state/i.test(m)) return 'Login tidak selesai. Coba masuk lagi dari browser yang sama.';
  if (/provider is not enabled|unsupported provider/i.test(m)) return 'Login Google belum dinyalakan.';
  if (k === 'offline') return 'Belum bisa tersambung. Periksa internetmu, lalu coba lagi.';
  if (k === 'belum') return 'Penyimpanan online belum disiapkan. Catatanmu tetap aman di HP ini.';
  if ((c === 'P0001' || c === '28000') && m && !BAWAAN.test(m)) return m; // pesan dari fungsi kita sudah berbahasa Indonesia
  if (k === 'login') return 'Kamu perlu masuk lagi.';
  if (k === 'izin') return 'Kamu tidak punya izin mengubah catatan ini.';
  if (k === 'data') return 'Ada catatan yang tidak bisa disimpan online.';
  if ((status || (e && e.status) || 0) >= 500) return 'Penyimpanan online sedang tidak bisa dibuka. Coba lagi nanti.';
  return 'Ada yang tidak beres. Coba lagi sebentar lagi.';
}
const gagal = (e, status) => Object.assign(new Error(bilang(e, status)), { kind: kindOf(e, status), kode: String((e && e.code) || status || (e && e.status) || '') });
const ok = async q => { let r; try { r = await q; } catch (e) { throw gagal(e); } if (r.error) throw gagal(r.error, r.status); return r.data; };

/* ---------- Pulang dari Google ---------- */
// Alamat kembali selalu bersih supaya persis sama dengan yang didaftarkan di Supabase. Isi alamat sebelumnya, misalnya
// ?ajakan=KODE, dititipkan di localStorage lalu dipasang lagi sebelum aplikasi sempat membacanya.
const BUANG = ['code', 'error', 'error_code', 'error_description', 'state', 'sb_flow_id'];
const bersih = u => { BUANG.forEach(k => u.searchParams.delete(k)); if (/(^#|&)(error|access_token|sb)\b/.test(u.hash)) u.hash = ''; return u; };
const tampil = u => window.history.replaceState(window.history.state, '', u.toString());
function pulang() {
  const u = new URL(window.location.href); if (!u.searchParams.has('code') && !u.searchParams.has('error')) return;
  try {
    const s = JSON.parse(window.localStorage.getItem(ASAL)); window.localStorage.removeItem(ASAL);
    if (s && Date.now() - s.at < 36e5) { for (const [k, v] of new URLSearchParams(s.q)) if (!u.searchParams.has(k)) u.searchParams.set(k, v); tampil(u); }
  } catch {}
}
// storageKey sendiri: aplikasi lain juga ada di alamat yang sama (dihabibi.github.io), jadi tempat menyimpan loginnya dipisah.
const uji = web && window.__supabase; // hanya untuk tes di komputer sendiri
export function buatClient() {
  if (web) pulang();
  if (web) try { localStorage.removeItem('bulanan:login'); } catch {} // sisa login dari proyek Supabase yang lama
  return createClient(uji ? uji.url : SUPABASE_URL, uji ? uji.key : SUPABASE_KEY, { auth: { flowType: 'pkce', detectSessionInUrl: web, persistSession: true, autoRefreshToken: true, storageKey: 'bulanan:masuk', ...(web ? {} : { storage: AsyncStorage }) }, db: { retry: false, timeout: 6e4 } });
}

/* ---------- API ---------- */
const PAGE = 500, akun = u => { const m = (u && u.user_metadata) || {}; return u ? { id: u.id, nama: m.full_name || m.name || (u.email || '').split('@')[0] || 'Tanpa nama', email: u.email || '' } : null; };
export const ajakan = code => { const l = web && window.location; return (l && /^https?:$/.test(l.protocol) ? l.origin + l.pathname.replace(/index\.html$/, '').replace(/\/*$/, '/') : SITUS) + '?ajakan=' + encodeURIComponent(code); };
let seq = 0;
export function buatApi(client) {
  let sudah = false;
  const ingat = u => { (u ? AsyncStorage.setItem(AKUN, JSON.stringify(u)) : AsyncStorage.removeItem(AKUN)).catch(() => {}); return u; };
  const terakhir = async () => { try { return JSON.parse(await AsyncStorage.getItem(AKUN)); } catch { return null; } };
  const tanya = async () => {
    const { error: x } = await client.auth.initialize(), { data, error } = await client.auth.getSession(); if (x && web) tampil(bersih(new URL(window.location.href)));
    if (data && data.session) return ingat(akun(data.session.user)); if (error && kindOf(error) === 'offline') return terakhir();
    if (x && !sudah) { sudah = true; throw gagal(x); } return ingat(null);
  };
  const rpc = (f, a) => ok(client.rpc(f, a));
  // Sesi habis harus terbaca sebagai "belum masuk", bukan "tidak punya izin", supaya antrean kirim tidak dibuang.
  const wajib = async () => {
    // Memperbarui sesi tanpa internet bisa menggantung sampai 30 detik, jadi dibatasi
    const { data, error } = await Promise.race([client.auth.getSession(), new Promise((_, n) => setTimeout(() => n(gagal({ message: 'Failed to fetch' })), 6000))]);
    if (!data || !data.session) throw gagal(error || { status: 401 }); return data.session.user.id;
  };
  return {
    // Tanpa internet supabase-js bisa mencoba sampai 30 detik, jadi setelah 3 detik dipakai akun terakhir di perangkat ini.
    sesi: () => new Promise((y, n) => { tanya().then(y, n); setTimeout(() => terakhir().then(u => u && y(u)), 3000); setTimeout(() => terakhir().then(y), 12000); }),
    padaSesi(cb) {
      let last; const { data } = client.auth.onAuthStateChange((ev, s) => { if (!s && ev !== 'SIGNED_OUT') return; const u = ingat(akun(s && s.user)), k = JSON.stringify(u); if (k === last) return; last = k; setTimeout(() => cb(u), 0); });
      return () => data.subscription.unsubscribe();
    },
    async masuk() {
      if (!web) throw new Error('Login di aplikasi HP belum tersedia. Buka lewat browser dulu.'); const h = new URL(window.location.href);
      try { window.localStorage.setItem(ASAL, JSON.stringify({ q: bersih(new URL(h)).search, at: Date.now() })); } catch {}
      await ok(client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: h.origin + h.pathname.replace(/index\.html$/, ''), queryParams: { prompt: 'select_account' } } }));
    },
    async keluar() { ingat(null); try { await client.auth.signOut({ scope: 'local' }); } catch {} }, // di perangkat ini saja
    async buku() {
      const me = await wajib();
      const [bs, ms] = await Promise.all([ok(client.from('bln_books').select('id,name,ver')), ok(client.from('bln_members').select('book_id,role').eq('user_id', me))]);
      return bs.map(b => { const m = ms.find(x => x.book_id === b.id); return m && { id: b.id, nama: b.name, ver: b.ver, peran: m.role, uid: me }; }).filter(Boolean).sort((a, b) => (b.peran === 'owner') - (a.peran === 'owner') || (a.nama < b.nama ? -1 : 1));
    },
    buat: nama => rpc('bln_create', { p_name: nama }), hapus: b => rpc('bln_delete', { p_book: b }),
    sembunyi: async b => ((await ok(client.from('bln_hidden').select('env').eq('book_id', b)))[0] || { env: [] }).env,
    aturSembunyi: (b, env) => rpc('bln_set_hidden', { p_book: b, p_env: env }),
    link: (b, baru) => rpc('bln_invite', { p_book: b, p_new: !!baru }).then(ajakan),
    info: c => rpc('bln_info', { p_code: String(c) }), minta: (c, peran, nama) => rpc('bln_ask', { p_code: String(c), p_role: peran, p_name: nama || null }), batalMinta: c => rpc('bln_cancel', { p_code: String(c) }),
    permintaan: b => ok(client.from('bln_requests').select('id,name,email,role,created_at').eq('book_id', b).eq('status', 'pending').order('created_at')),
    orang: b => ok(client.from('bln_members').select('user_id,name,email,role').eq('book_id', b).neq('role', 'owner').order('created_at')),
    jawab: (id, terima, peran) => rpc('bln_decide', { p_request: id, p_accept: !!terima, p_role: peran || null }),
    aturPeran: (b, u, peran) => rpc('bln_set_role', { p_book: b, p_user: u, p_role: peran }), cabut: (b, u) => rpc('bln_remove', { p_book: b, p_user: u }), tinggalkan: b => rpc('bln_leave', { p_book: b }),
    async tarik(b, sejak) {
      await wajib();
      const out = []; let dari = sejak ? new Date(stamp(sejak) / 1000 - 3e5).toISOString() : null; // mundur 5 menit: penyimpanan yang selesai belakangan tidak terlewat
      for (;;) {
        let q = client.from('bln_rows').select('kind,id,data,deleted,updated_at').eq('book_id', b).order('updated_at').order('kind').order('id').limit(PAGE); if (dari) q = q.gte('updated_at', dari);
        const l = await ok(q); out.push(...l); if (l.length < PAGE) return out; const t = l[l.length - 1].updated_at; if (t === dari) return out; dari = t;
      }
    },
    async kirim(b, rows) { // hasilnya baris yang tersimpan beserta waktu servernya. Yang isinya sama persis dilewati server
      await wajib(); const out = [], mati = {}; for (const r of rows) if (r.deleted) (mati[r.kind] = mati[r.kind] || []).push(r.id);
      for (const k in mati) out.push(...await ok(client.from('bln_rows').update({ deleted: true }).eq('book_id', b).eq('kind', k).in('id', mati[k]).select('kind,id,updated_at')));
      const l = rows.filter(r => !r.deleted); if (l.length) out.push(...await ok(client.from('bln_rows').upsert(l.map(r => ({ book_id: b, kind: r.kind, id: r.id, data: r.data, deleted: false })), { onConflict: 'book_id,kind,id' }).select('kind,id,updated_at')));
      return out;
    },
    // cb: { rows } | { buku } | { orang } | { minta } | { lagi }. lagi = (kembali) tersambung, mungkin ada yang terlewat.
    pantau(b, cb) {
      let box = null, timer; const on = { schema: 'public', event: '*', filter: 'book_id=eq.' + b };
      const ch = client.channel(`bulanan:${b}:${++seq}`)
        .on('postgres_changes', { ...on, table: 'bln_rows' }, p => { if (!p.new || !p.new.id) return; (box = box || []).push(p.new); timer = timer || setTimeout(() => { const l = box; box = timer = null; cb({ rows: l }); }, 120); })
        .on('postgres_changes', { ...on, filter: 'id=eq.' + b, table: 'bln_books' }, () => cb({ buku: true })).on('postgres_changes', { ...on, table: 'bln_members' }, () => cb({ orang: true })).on('postgres_changes', { ...on, table: 'bln_requests' }, () => cb({ minta: true }))
        .subscribe(s => s === 'SUBSCRIBED' && cb({ lagi: true }));
      return () => { clearTimeout(timer); client.removeChannel(ch); };
    },
  };
}
