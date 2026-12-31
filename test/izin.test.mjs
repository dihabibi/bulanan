import test from 'node:test';
import assert from 'node:assert/strict';
import { buat, U } from './alat.mjs';
const tolak = (p, re = /./) => assert.rejects(p, e => re.test(e.message));
const isi = async (d, b) => {
  for (const [k, id, x] of [['env', 'pokok', { n: 'Pokok' }], ['env', 'pribadi', { n: 'Pribadi' }], ['jatah', '2027-01:pokok', { e: 'pokok', j: 100 }], ['jatah', '2027-01:pribadi', { e: 'pribadi', j: 50 }],
    ['tx', 't1', { e: 'pokok', n: 'Beras', j: 10 }], ['tx', 't2', { e: 'pribadi', n: 'Kado', j: 20 }], ['tx', 'gaji:2027-01', { e: '_masuk', n: 'Uang masuk', j: 900 }], ['tagihan', 'g1', { e: 'pribadi', n: 'Arisan' }], ['bulan', '2026-12', { ke: {} }]]) await d.put('raka', b, k, id, x);
};
const siap = async (role = 'lihat', o) => {
  const d = await buat(o), [{ b }] = await d.as('raka', `select bln_create('Raka') b`); await isi(d, b); await d.as('raka', `select bln_set_hidden($1, '{pribadi,_masuk}')`, [b]);
  const [{ c }] = await d.as('raka', `select bln_invite($1) c`, [b]); await d.as('sinta', `select bln_ask($1, $2, 'Sinta')`, [c, role]);
  return { ...d, b, c, terima: async r => { const [{ id }] = await d.as('raka', `select id from bln_requests where status = 'pending'`); await d.as('raka', `select bln_decide($1, true, $2)`, [id, r || null]); } };
};
const lihat = async (d, who) => (await d.as(who, `select kind || '/' || id k from bln_rows order by 1`)).map(r => r.k);

test('yang belum diizinkan tidak melihat apa pun', async () => {
  const d = await siap();
  for (const t of ['bln_books', 'bln_rows', 'bln_members', 'bln_hidden', 'bln_requests']) assert.equal((await d.as('sinta', `select * from ${t}`)).length, 0, t);
  for (const t of ['bln_books', 'bln_rows', 'bln_members', 'bln_hidden', 'bln_requests', 'bln_invites', 'bln_request_log']) await tolak(d.as(null, `select * from ${t}`), /permission/);
  await tolak(d.as('sinta', `select * from bln_invites`), /permission/); await tolak(d.as('raka', `select * from bln_request_log`), /permission/);
  const [{ i }] = await d.as(null, `select bln_info($1) i`, [d.c]); assert.deepEqual(i, { owner: 'Raka', mine: null, book: null });
  assert.deepEqual((await d.as('sinta', `select bln_info($1) i`, [d.c]))[0].i, { owner: 'Raka', mine: 'pending', book: null });
  await tolak(d.put('sinta', d.b, 'tx', 'x', { e: 'pokok' }), /row-level/);
});
test('setelah diizinkan: hanya amplop yang dibuka', async () => {
  const d = await siap(); await d.terima();
  assert.deepEqual(await lihat(d, 'sinta'), ['bulan/2026-12', 'env/pokok', 'jatah/2027-01:pokok', 'tx/t1']);
  assert.equal((await lihat(d, 'raka')).length, 9); assert.equal((await d.as('sinta', `select * from bln_hidden`)).length, 0);
  assert.deepEqual((await d.as('sinta', `select user_id from bln_members`)).map(r => r.user_id), [U.sinta]);
  await d.as('raka', `select bln_set_hidden($1, '{}')`, [d.b]); assert.equal((await lihat(d, 'sinta')).length, 9);
  assert.deepEqual(await lihat(d, 'asing'), []);
});
test('lihat saja tidak bisa menulis', async () => {
  const d = await siap(); await d.terima();
  await tolak(d.put('sinta', d.b, 'tx', 'baru', { e: 'pokok', j: 1 }), /row-level/); await tolak(d.put('sinta', d.b, 'tx', 't1', { e: 'pokok', j: 1 }), /row-level/);
  await tolak(d.as('sinta', `update bln_rows set deleted = true where id = 't1'`), /row-level/); await tolak(d.as('sinta', `delete from bln_rows`), /permission/);
});
test('ikut mencatat: menambah dan mengubah catatannya sendiri', async () => {
  const d = await siap('catat'); await d.terima();
  await d.put('sinta', d.b, 'tx', 's1', { e: 'pokok', n: 'Sayur', j: 5 }); await d.put('sinta', d.b, 'tx', 's1', { e: 'pokok', n: 'Sayur', j: 6 });
  await d.as('sinta', `update bln_rows set deleted = true where id = 's1'`);
  await tolak(d.put('sinta', d.b, 'tx', 't1', { e: 'pokok', j: 1 }), /row-level/); await tolak(d.put('sinta', d.b, 'tx', 's2', { e: 'pribadi', j: 1 }), /row-level/); await tolak(d.put('sinta', d.b, 'tx', 's3', { e: '_masuk', j: 1 }), /row-level/); await tolak(d.put('sinta', d.b, 'tx', 's4', { j: 1 }), /row-level/);
  await tolak(d.put('sinta', d.b, 'env', 'baru', { n: 'x' }), /row-level/); await tolak(d.put('sinta', d.b, 'jatah', '2027-01:pokok', { e: 'pokok', j: 9 }), /row-level/);
  await tolak(d.as('sinta', `insert into bln_rows (book_id, kind, id, data, created_by) values ($1, 'tx', 'z', '{}', $2)`, [d.b, U.raka]), /permission/);
  // Menebak id catatan yang tersembunyi tidak membocorkan isinya
  await tolak(d.put('sinta', d.b, 'tx', 't2', { e: 'pokok', j: 1 }), /row-level/); assert.equal((await d.db.query(`select data->>'j' j from bln_rows where id = 't2'`)).rows[0].j, '20');
});
test('pemilik saja yang mengatur', async () => {
  const d = await siap(); await d.terima();
  for (const q of [`bln_set_hidden('${d.b}', '{}')`, `bln_delete('${d.b}')`, `bln_invite('${d.b}')`, `bln_set_role('${d.b}', '${U.sinta}', 'catat')`, `bln_remove('${d.b}', '${U.sinta}')`]) { await tolak(d.as('sinta', 'select ' + q), /Hanya pemilik/); await tolak(d.as('asing', 'select ' + q), /Hanya pemilik/); await tolak(d.as(null, 'select ' + q), /permission/); }
  for (const f of ['bln_new_invite', 'bln_pemilik']) await tolak(d.as('raka', `select ${f}('${d.b}')`), /permission/);
  await d.as('raka', `select bln_set_role($1, $2, 'catat')`, [d.b, U.sinta]); await d.put('sinta', d.b, 'tx', 'a', { e: 'pokok', j: 1 });
  await d.as('raka', `select bln_remove($1, $2)`, [d.b, U.sinta]); assert.deepEqual(await lihat(d, 'sinta'), []); await tolak(d.as('raka', `select bln_remove($1, $2)`, [d.b, U.raka]), /tidak punya akses/);
  await tolak(d.as('raka', `select bln_leave($1)`, [d.b]), /catatanmu sendiri/);
});
test('link: satu per catatan, bisa diganti, pengajuan dibatasi', async () => {
  const d = await siap(); assert.equal((await d.as('raka', `select bln_invite($1) c`, [d.b]))[0].c, d.c); assert.match(d.c, /^[A-Za-z0-9]{24}$/);
  await tolak(d.as('sinta', `select bln_ask($1, 'lihat', 'Sinta')`, [d.c]), /sudah terkirim/); await tolak(d.as('raka', `select bln_ask($1, 'lihat', 'x')`, [d.c]), /sudah punya akses/); await tolak(d.as('wati', `select bln_ask($1, 'owner', 'x')`, [d.c]), /Pilih dulu/);
  for (let i = 0; i < 2; i++) { await d.as('sinta', `select bln_cancel($1)`, [d.c]); await d.as('sinta', `select bln_ask($1, 'lihat', 'Sinta')`, [d.c]); }
  await d.as('sinta', `select bln_cancel($1)`, [d.c]); await tolak(d.as('sinta', `select bln_ask($1, 'lihat', 'Sinta')`, [d.c]), /tiga kali/);
  const [{ c }] = await d.as('raka', `select bln_invite($1, true) c`, [d.b]); assert.notEqual(c, d.c); await tolak(d.as('wati', `select bln_info($1)`, [d.c]), /tidak berlaku/); await d.as('wati', `select bln_ask($1, 'lihat', '')`, [c]);
  assert.equal((await d.as('raka', `select name from bln_requests`))[0].name, 'wati');
});
test('ditolak, lalu menghapus semuanya', async () => {
  const d = await siap(), [{ id }] = await d.as('raka', `select id from bln_requests`); await d.as('raka', `select bln_decide($1, false)`, [id]); assert.deepEqual(await lihat(d, 'sinta'), []);
  assert.equal((await d.as('sinta', `select bln_info($1) i`, [d.c]))[0].i.mine, 'rejected'); await tolak(d.as('raka', `select bln_decide($1, true)`, [id]), /sudah dijawab/);
  assert.equal((await d.as('raka', `select bln_create('Lagi') b`))[0].b, d.b); await d.as('raka', `select bln_delete($1)`, [d.b]);
  for (const t of ['bln_books', 'bln_rows', 'bln_members', 'bln_requests', 'bln_invites', 'bln_hidden']) assert.equal((await d.db.query(`select * from ${t}`)).rows.length, 0, t);
});
test('baris: waktu selalu naik, isi yang sama dilewati, ukuran dibatasi', async () => {
  const d = await siap(), t = async () => +new Date((await d.db.query(`select updated_at a from bln_rows where id = 't1'`)).rows[0].a), a = await t();
  assert.equal((await d.put('raka', d.b, 'tx', 't1', { e: 'pokok', n: 'Beras', j: 10 })).length, 0); assert.equal(await t(), a); await d.put('raka', d.b, 'tx', 't1', { e: 'pokok', n: 'Beras', j: 11 }); assert.ok(await t() >= a);
  await tolak(d.put('raka', d.b, 'tx', 'besar', { e: 'pokok', n: 'x'.repeat(3000) }), /bln_rows_ukuran/); await tolak(d.put('raka', d.b, 'lain', 'x', {}), /kind/);
});
test('email: satu per permintaan, nama tidak terbaca sebagai HTML', async () => {
  const d = await buat({ email: true }), [{ b }] = await d.as('raka', `select bln_create('Raka') b`), [{ c }] = await d.as('raka', `select bln_invite($1) c`, [b]);
  await d.as('sinta', `select bln_ask($1, 'catat', 'Sinta <b>x</b>')`, [c]); let l = (await d.db.query('select * from net.antre')).rows; assert.equal(l.length, 1); const m = l[0].body;
  assert.deepEqual(m.to, ['raka@contoh.id']); assert.match(m.subject, /^Sinta .* minta akses ke catatan bulananmu$/); assert.match(m.text, new RegExp(`\\?izin=${b}$`)); assert.ok(!m.html.includes('<b>x')); assert.match(m.html, /&lt;b&gt;/); assert.match(m.text, /ikut mencatat/);
  const [{ id }] = await d.as('raka', `select id from bln_requests`); await d.as('raka', `select bln_decide($1, true)`, [id]); assert.equal((await d.db.query('select * from net.antre')).rows.length, 1); assert.equal((await d.db.query('select * from bln_mail_log')).rows.length, 1);
  await d.db.exec('drop function net.http_post'); await d.as('wati', `select bln_ask($1, 'lihat', 'Wati')`, [c]); assert.equal((await d.as('raka', `select * from bln_requests where status = 'pending'`)).length, 1);
});
test('proyek Supabase baru, tanpa hak bawaan: semua tetap jalan dan yang tertutup tetap tertutup', async () => {
  const d = await siap('catat', { bawaan: false }); assert.equal((await d.as(null, `select bln_info($1) x`, [d.c]))[0].x.owner, 'Raka'); await tolak(d.as(null, `select * from bln_rows`), /permission denied/);
  assert.deepEqual(await lihat(d, 'sinta'), []); await d.terima('catat'); assert.deepEqual(await lihat(d, 'sinta'), ['bulan/2026-12', 'env/pokok', 'jatah/2027-01:pokok', 'tx/t1']); await d.put('sinta', d.b, 'tx', 's1', { e: 'pokok', n: 'Telur', j: 5 }); assert.equal((await lihat(d, 'raka')).length, 10);
  for (const f of ['email_pasang(\'re_abcdefghijk\')', 'email_cek()', 'email_matikan()', 'bln_kirim(\'a\', \'b\', array[\'c\'], \'d\', \'e\')']) for (const w of ['sinta', null]) await tolak(d.as(w, `select public.${f}`), /permission denied/); // hanya pemilik proyek
});
