import test from 'node:test';
import assert from 'node:assert/strict';
import { createSync } from '../src/cloud/sync.js';
import { awal, taruh, buang } from '../src/data/uang.js';
import { buat } from './alat.mjs';
const tx = (id, j = 1, e = 'pokok') => ({ id, d: '2027-01-12', n: id, j, e, c: 'tulis', at: 1 }), W = ms => new Promise(r => setTimeout(r, ms));
// Server sungguhan (PGlite dengan bulanan.sql), dua HP, jaringan yang bisa diputus
async function dunia() {
  const d = await buat(), [{ b }] = await d.as('raka', `select bln_create('Raka') b`), pantau = new Set(), net = { mati: new Set(), n: 0 };
  const err = e => { throw Object.assign(new Error(e.message), { kind: e.code === '42501' || /row-level|permission/.test(e.message) ? 'izin' : 'data' }); };
  const api = (who, ini = {}) => ({
    async tarik(_, s) { if (net.mati.has(who)) throw Object.assign(new Error('x'), { kind: 'offline' }); return (await d.as(who, `select kind, id, data, deleted, updated_at::text from bln_rows where book_id = $1 ${s ? 'and updated_at >= $2::timestamptz' : ''} order by updated_at`, s ? [b, s] : [b])); },
    async kirim(_, rows) { if (net.mati.has(who)) throw Object.assign(new Error('x'), { kind: 'offline' }); net.n++; const out = []; for (const r of rows) try { out.push(...(r.deleted ? await d.as(who, `update bln_rows set deleted = true where book_id = $1 and kind = $2 and id = $3 returning kind, id, updated_at::text`, [b, r.kind, r.id]) : await d.as(who, `insert into bln_rows (book_id, kind, id, data) values ($1,$2,$3,$4) on conflict (book_id, kind, id) do update set data = excluded.data, deleted = false returning kind, id, updated_at::text`, [b, r.kind, r.id, r.data]))); } catch (e) { err(e); } if (out.length) for (const p of pantau) if (p.ini !== ini) p.cb({ lagi: true }); return out; },
    pantau: (_, cb) => { const p = { ini, cb }; pantau.add(p); return () => pantau.delete(p); },
  });
  const hp = async (who, o = {}) => {
    const h = { st: o.st || awal(), log: [], simpan: o.simpan || {} }, storage = { getItem: async k => h.simpan[k] || null, setItem: async (k, v) => { h.simpan[k] = v; }, removeItem: async k => { delete h.simpan[k]; } };
    const s = createSync({ api: api(who), book: b, pemilik: who === 'raka', get: () => h.st, set: f => { h.st = f(h.st); }, storage, onStatus: (k, m) => h.log.push(k + (m ? ':' + m : '')), onEvent: () => {}, jeda: 5, ulang: 20 });
    h.ubah = f => { const a = h.st; h.st = f(a); s.ubah(a, h.st); }; h.s = s; await s.start(o.semua); return h;
  };
  return { ...d, b, hp, net };
}
const tenang = async (...h) => { for (let i = 0; i < 60; i++) { await W(20); if (h.every(x => !x.s.sisa())) { await W(150); if (h.every(x => !x.s.sisa())) return; } } throw new Error('tidak kunjung tenang'); };
const sama = async (a, b) => { for (let i = 0; i < 80; i++) { if (JSON.stringify(Object.keys(a.st.tx).sort().map(k => a.st.tx[k])) === JSON.stringify(Object.keys(b.st.tx).sort().map(k => b.st.tx[k])) && !a.s.sisa() && !b.s.sisa()) return; await W(25); } throw new Error('tidak pernah sama'); };

test('unggah pertama, lalu dua HP saling mengikuti', async () => {
  const w = await dunia(), A = await w.hp('raka', { st: taruh(awal(), 'tx', tx('a'), tx('b')), semua: true }), B = await w.hp('raka'); await tenang(A, B); assert.deepEqual(B.st, A.st);
  B.ubah(s => taruh(s, 'tx', tx('c', 5))); A.ubah(s => buang(s, 'tx', 'a')); await tenang(A, B); await sama(A, B); assert.deepEqual(Object.keys(A.st.tx).sort(), ['b', 'c']); assert.deepEqual(A.st, B.st); assert.equal(A.log.at(-1), 'sinkron');
  A.s.stop(); B.s.stop();
});
test('mencatat tanpa internet, aplikasi ditutup, lalu tersambung lagi', async () => {
  const w = await dunia(), A = await w.hp('raka', { semua: true }), B = await w.hp('raka'); await tenang(A, B); w.net.mati.add('raka');
  A.ubah(s => taruh(s, 'tx', tx('luring', 9))); await W(60); assert.ok(A.log.includes('offline')); assert.equal(A.s.sisa(), 1); A.s.stop(); B.s.stop();
  w.net.mati.clear(); const A2 = await w.hp('raka', { st: A.st, simpan: A.simpan }), C = await w.hp('raka'); await tenang(A2, C); assert.equal(C.st.tx.luring.j, 9); A2.s.stop(); C.s.stop();
});
test('diubah lagi selama mengirim tidak hilang, yang sama tidak dikirim ulang', async () => {
  const w = await dunia(), A = await w.hp('raka', { semua: true }), B = await w.hp('raka'); await tenang(A, B);
  for (let i = 1; i <= 12; i++) { A.ubah(s => taruh(s, 'tx', tx('x', i))); await W(3); } await tenang(A, B); await sama(A, B); assert.equal(B.st.tx.x.j, 12); const n = w.net.n; await A.s.sekarang(); await B.s.sekarang(); assert.equal(w.net.n, n); A.s.stop(); B.s.stop();
});
test('orang yang diizinkan: hanya amplop yang terbuka, dan ikut berubah saat ditutup', async () => {
  const w = await dunia(), A = await w.hp('raka', { st: taruh(awal(), 'tx', tx('a'), tx('rahasia', 7, 'pribadi')), semua: true }); await tenang(A); const { as, b } = w;
  await as('raka', `select bln_set_hidden($1, '{pribadi}')`, [b]); const [{ c }] = await as('raka', `select bln_invite($1) c`, [b]); await as('sinta', `select bln_ask($1, 'catat', 'Sinta')`, [c]); const [{ id }] = await as('raka', `select id from bln_requests`); await as('raka', `select bln_decide($1, true)`, [id]);
  const S = await w.hp('sinta', { st: { env: {}, jatah: {}, tx: {}, tagihan: {}, bulan: {} } }); await tenang(S); assert.deepEqual(Object.keys(S.st.tx), ['a']); assert.ok(!S.st.env.pribadi); assert.ok(S.st.env.pokok);
  S.ubah(s => taruh(s, 'tx', tx('dari-sinta', 3))); await tenang(A, S); assert.equal(A.st.tx['dari-sinta'].j, 3);
  S.ubah(s => taruh(s, 'tx', tx('a', 999))); await tenang(S); await W(100); assert.equal(S.st.tx.a.j, 1, 'catatan pemilik kembali seperti semula'); assert.ok(S.log.some(x => /^gagal:/.test(x))); assert.equal(A.st.tx.a.j, 1); assert.equal(S.log.at(-1), 'sinkron');
  await as('raka', `select bln_set_hidden($1, '{pribadi,pokok}')`, [b]); await S.s.penuh(); assert.deepEqual(Object.keys(S.st.tx), []); assert.ok(!S.st.env.pokok); assert.equal(Object.keys(A.st.tx).length, 3); A.s.stop(); S.s.stop();
});
test('dihapus di satu HP selama HP lain mati', async () => {
  const w = await dunia(), A = await w.hp('raka', { st: taruh(awal(), 'tx', tx('a'), tx('b')), semua: true }), B = await w.hp('raka'); await tenang(A, B); B.s.stop(); A.ubah(s => buang(s, 'tx', 'b')); await tenang(A);
  const B2 = await w.hp('raka', { st: B.st, simpan: B.simpan }); await tenang(B2); assert.deepEqual(Object.keys(B2.st.tx), ['a']); assert.ok(await B2.s.tuntas()); A.s.stop(); B2.s.stop();
});
