import test from 'node:test';
import assert from 'node:assert/strict';
import * as U from '../src/data/uang.js';
import { baca, nilaiKata, tebak } from '../src/data/catat.js';
import { bacaNota } from '../src/data/nota.js';
import { excel } from '../src/data/xlsx.js';
import { strFromU8, unzipSync } from 'fflate';
const KINI = '2027-01-12', tx = (d, n, j, e, id = n) => ({ id, d, n, j, e, c: 'tulis', at: 1 });
const isi = () => U.taruh(U.mulaiBulan(U.awal(), '2027-01', { masuk: 8500000, jatah: { pokok: 4200000, anak: 1600000, pribadi: 2700000 } }), 'tx',
  tx('2027-01-01', 'Kontrakan', 1200000, 'pokok'), tx('2027-01-03', 'Popok', 136000, 'anak'), tx('2027-01-05', 'Kacamata', 1000000, 'pribadi'), tx('2027-01-12', 'Kopi', 24000, 'pribadi'), tx('2027-01-12', 'Sayur', 48000, 'pokok'));
const b = (t, st = isi()) => baca(st, t, KINI).map(x => [x.n, x.j, x.e]);

test('ringkasan bulan', () => {
  const r = U.ringkas(isi(), '2027-01', KINI), e = Object.fromEntries(r.envs.map(x => [x.id, x]));
  assert.equal(r.sisa, 8500000 - 2408000); assert.equal(r.hari, 20); assert.equal(r.sehari, 304000); assert.equal(r.hariIni, 72000); assert.equal(r.masuk, 8500000); assert.equal(e.pokok.sisa, 2952000); assert.equal(e.pribadi.sisa, 1676000); assert.equal(e.pribadi.n, 'Simpanan pribadi'); assert.ok(!e.pokok.lewat);
  assert.equal(U.ringkas(isi(), '2027-01', '2027-02-03').hari, 0); const h = U.sisaHarian(isi(), '2027-01', KINI); assert.equal(h.l.length, 12); assert.equal(h.l[0], 7300000); assert.equal(h.l[11], r.sisa);
  assert.equal(U.rp(-1234567), '-Rp1.234.567'); assert.equal(U.keAngka('Rp8.500.000'), 8500000); assert.equal(U.geser('2027-03-01', -1), '2027-02-28'); assert.equal(U.bulanLain('2027-01', -1), '2026-12'); assert.equal(U.namaHari('2027-01-10', KINI), 'Minggu, 10 Januari');
});
test('bulan baru memakai kategori dan jatah bulan sebelumnya', () => {
  let st = isi(); const F = '2027-02', kini = '2027-02-01';
  assert.ok(!U.sudahMulai(st, F)); assert.equal(U.jatahDi(st, F, 'pokok'), 4200000); // dipinjam dulu
  const u = U.usulBulan(st, F); assert.equal(u.dari, '2027-01'); assert.equal(u.masuk, 8500000); assert.deepEqual(u.jatah, { pokok: 4200000, anak: 1600000, pribadi: 2700000 }); assert.deepEqual(u.sisa, { pokok: 2952000, anak: 1464000, pribadi: 1676000 });
  const mulai = U.mulaiBulan(st, F, { masuk: u.masuk, jatah: u.jatah }), ke = { pokok: 'simpan', anak: 'bawa' }; assert.deepEqual(U.bawaan(st, u.sisa, ke), { pribadi: 2952000 + 1676000, anak: 1464000 }); // sisa pokok jadi simpanan, sisa simpanan sendiri ikut terkumpul
  st = U.tutupBulan(mulai, '2027-01', ke); assert.deepEqual(U.bukaBulan(st, '2027-01'), mulai);
  const r = U.ringkas(st, F, kini), e = Object.fromEntries(r.envs.map(x => [x.id, x])); assert.equal(e.anak.jatah, 1600000 + 1464000); assert.equal(e.pokok.jatah, 4200000); assert.equal(e.pribadi.jatah, 2700000 + 4628000); assert.equal(r.masuk, 8500000); assert.equal(r.hariIni, 0);
  assert.equal(U.ringkas(U.tutupBulan(mulai, '2027-01', {}), F, kini).sisa, 8500000 + 6092000); // tidak ada uang yang hilang
  assert.equal(U.usulBulan(st, '2027-03').jatah.anak, 1600000); // sisa bawaan tidak ikut jadi jatah tetap
  const tanpa = U.taruh(mulai, 'env', { ...st.env.pribadi, arsip: true }); assert.deepEqual(U.bawaan(tanpa, { pokok: 5, anak: 6 }, {}), { pokok: 5, anak: 6 }); // amplop simpanannya dihapus: semua tetap di tempatnya
  assert.equal(U.mulaiBulan(st, F, { masuk: 0, jatah: u.jatah }).tx['gaji:2027-02'], undefined);
  const lagi = U.mulaiBulan(st, F, { masuk: 9e6, jatah: { ...u.jatah, anak: 1700000 } }); assert.equal(U.jatahDi(lagi, F, 'anak'), 1700000 + 1464000); // mengubah jatah tidak menghilangkan sisa bawaan
  assert.equal(U.usulBulan(U.awal(), F).dari, null); // pertama kali
});
test('pindah jatah, termasuk di bulan yang belum dimulai', () => {
  let st = U.pindahJatah(isi(), '2027-01', 'pokok', 'pribadi', 100000); assert.equal(U.jatahDi(st, '2027-01', 'pokok'), 4100000); assert.equal(U.jatahDi(st, '2027-01', 'pribadi'), 2800000);
  st = U.pindahJatah(isi(), '2027-02', 'pokok', 'pribadi', 100000); assert.ok(U.sudahMulai(st, '2027-02')); assert.equal(U.jatahDi(st, '2027-02', 'anak'), 1600000); assert.equal(st.bulan['2027-01'], undefined); assert.equal(st.tx['gaji:2027-02'], undefined);
  st = U.tutupBulan(isi(), '2027-01', { pokok: 'bawa' }); assert.equal(U.jatahDi(st, '2027-02', 'pokok'), 4200000 + 2952000); assert.equal(U.jatahDi(st, '2027-02', 'anak'), 1600000); // tutup bulan sebelum bulan depan dimulai
});
test('tagihan rutin', () => {
  let st = U.taruh(isi(), 'tagihan', { id: 'a', n: 'Arisan', j: 100000, e: 'pribadi', t: 31, dari: '2027-01' }); assert.equal(U.daftarTagihan(st, '2027-02')[0].d, '2027-02-28'); assert.equal(U.daftarTagihan(st, '2026-12').length, 0);
  st = U.bayar(st, U.daftarTagihan(st, '2027-01')[0], '2027-01', KINI); assert.ok(U.daftarTagihan(st, '2027-01')[0].lunas); assert.ok(!U.daftarTagihan(st, '2027-02')[0].lunas); assert.equal(U.ringkas(st, '2027-01', KINI).hariIni, 172000); st = U.bayar(st, U.daftarTagihan(st, '2027-01')[0], '2027-01', KINI); assert.ok(!U.daftarTagihan(st, '2027-01')[0].lunas);
});
test('membaca tulisan', () => {
  assert.deepEqual(b('susu 45rb, bensin 30rb, telur 1 kg 29rb'), [['Susu', 45000, 'anak'], ['Bensin', 30000, 'pribadi'], ['Telur 1 kg', 29000, 'pokok']]);
  assert.deepEqual(b('kopi 18'), [['Kopi', 18000, 'pribadi']]); assert.deepEqual(b('popok 1,5jt'), [['Popok', 1500000, 'anak']]); assert.deepEqual(b('beras Rp74.000,00'), [['Beras', 74000, 'pokok']]); assert.deepEqual(b('susu 6 kotak 45.000 dan bensin 30 ribu'), [['Susu 6 kotak', 45000, 'anak'], ['Bensin', 30000, 'pribadi']]);
  assert.deepEqual(b('45rb susu'), [['Susu', 45000, 'anak']]); assert.deepEqual(b('gaji 8,5 juta'), [['Gaji', 8500000, '_masuk']]); assert.deepEqual(b('makan siang'), []); assert.deepEqual(b('kopi 500 perak'), [['Kopi', 500, 'pribadi']]); assert.deepEqual(b('parkir rp 500'), [['Parkir', 500, 'pribadi']]);
  assert.deepEqual(b('nabung 200rb\npulsa 50k'), [['Nabung', 200000, 'pribadi'], ['Pulsa', 50000, 'pokok']]); assert.deepEqual(b('50rb'), [['Pengeluaran', 50000, 'pribadi']]); assert.deepEqual(b('token listrik 1.250.000'), [['Token listrik', 1250000, 'pokok']]);
});
test('membaca ucapan', () => {
  for (const [t, n] of [['enam puluh delapan ribu', 68000], ['seratus dua puluh lima ribu', 125000], ['dua belas ribu lima ratus', 12500], ['satu juta dua ratus ribu', 1200000], ['seribu lima ratus', 1500], ['sebelas ribu', 11000], ['setengah juta', 500000], ['tiga ratus lima puluh ribu', 350000], ['sejuta', 1000000], ['sembilan ratus sembilan puluh sembilan ribu', 999000]]) assert.equal(nilaiKata(t), n, t);
  assert.deepEqual(b('Tadi beli popok enam puluh delapan ribu terus parkir lima ribu'), [['Popok', 68000, 'anak'], ['Parkir', 5000, 'pribadi']]); assert.deepEqual(b('beli dua kopi tiga puluh ribu'), [['Dua kopi', 30000, 'pribadi']]); assert.deepEqual(b('Bensin Rp30.000'), [['Bensin', 30000, 'pribadi']]);
});
test('tanggal di dalam tulisan', () => {
  assert.deepEqual(baca(isi(), 'kemarin bensin 30rb, kopi 18rb, sayur 20rb tgl 5, telur 3 hari lalu 29rb', KINI).map(x => [x.n, x.d]), [['Bensin', '2027-01-11'], ['Kopi', KINI], ['Sayur', '2027-01-05'], ['Telur', '2027-01-09']]);
});
test('tebakan belajar dari catatan lama', () => {
  let st = U.taruh(isi(), 'tx', { ...tx('2027-01-08', 'Bensin motor', 30000, 'pokok') }); assert.equal(tebak(st, 'bensin motor'), 'pokok'); assert.equal(tebak(st, 'bensin'), 'pokok'); assert.equal(tebak(isi(), 'bensin'), 'pribadi');
  st = U.taruh(isi(), 'env', { id: 'lib', n: 'Liburan', w: 'ungu', o: 9 }); assert.equal(tebak(st, 'tiket liburan'), 'lib'); assert.equal(tebak(U.taruh(isi(), 'env', { ...isi().env.anak, arsip: true }), 'popok'), 'pribadi'); assert.equal(tebak(isi(), 'susu anak'), 'anak');
});
test('membaca nota', () => {
  const N = t => bacaNota(isi(), t.trim().split('\n').map(x => ({ t: x, y: 90 })), KINI);
  let r = N(`TOKO MAKMUR JAYA\nJl. Melati No. 12\n12/01/27 10:33\nBERAS 5 KG 74.000\nTELUR 1 KG 29.500\nSUSU UHT 6 KTK 39.000\nPOPOK M 1 PAK 68.000\nKOPI SACHET 12.000\nSABUN MANDI l4.5OO\nTOTAL 237.000\nTUNAI 250.000\nKEMBALI 13.000`);
  assert.equal(r.toko, 'TOKO MAKMUR JAYA'); assert.equal(r.d, KINI); assert.equal(r.total, 237000); assert.ok(r.cocok); assert.deepEqual(r.item.map(x => [x.n, x.j, x.e, x.ragu]), [['Beras 5 kg', 74000, 'pokok', false], ['Telur 1 kg', 29500, 'pokok', false], ['Susu uht 6 ktk', 39000, 'anak', false], ['Popok m 1 pak', 68000, 'anak', false], ['Kopi sachet', 12000, 'pribadi', false], ['Sabun mandi', 14500, 'pokok', true]]);
  r = N(`INDOMARET\nINDOMIE GORENG 2 3.500 7.000\nMINYAK GORENG 1L\n1 x 21.900 21.900\nTotal Item 3\nSub Total 28.900\nPPN 2.864\nTotal Belanja Rp 28.900\nDebit 28.900`); assert.deepEqual(r.item.map(x => [x.n, x.j]), [['Indomie goreng', 7000], ['Minyak goreng 1l', 21900]]); assert.ok(r.cocok);
  r = N(`Warung Bu Tini\nTotal 52.000`); assert.deepEqual(r.item.map(x => [x.n, x.j, x.ragu]), [['Belanja Warung Bu Tini', 52000, true]]); assert.equal(N(`@@\n--`).item.length, 0); assert.ok(!N(`Toko A\nGula 15.000\nTeh 8.000\nTotal 39.000`).cocok);
  r = N(`Toko A\nW BERAS 714.000\nES TEH 5.000\nTotal 79.000`); assert.deepEqual(r.item.map(x => [x.n, x.j, x.ragu]), [['Beras', 74000, true], ['Es teh', 5000, false]]); assert.equal(N(`Gula 15.000`).total, 0);
});
test('Excel bisa dibuka dan angkanya angka', () => {
  const z = unzipSync(excel(U.taruh(isi(), 'tx', tx('2027-01-09', 'Kado <A&B> "x"', 5, 'pribadi')), KINI)), s = strFromU8(z['xl/worksheets/sheet1.xml']); assert.match(s, /<v>1200000<\/v>/); assert.match(s, /Kado &lt;A&amp;B&gt;/); assert.match(s, new RegExp(`<v>${46023 + 365}</v>`)); assert.ok(z['xl/worksheets/sheet2.xml']);
});
test('cadangan yang diubah tangan tidak merusak layar', () => {
  assert.equal(U.bacaCadangan('{'), null); assert.equal(U.bacaCadangan('{"app":"trah","data":{}}'), null);
  const s = U.bacaCadangan(JSON.stringify({ app: 'bulanan', data: { env: { a: { n: 5, w: 'x' } }, tx: { t: { d: '2027-13-01', e: 'a' }, u: { d: '2027-01-01', e: 'a', j: '9', n: null } }, jatah: { x: { b: '2027-01', e: 'a' } } } })); assert.equal(s.env.a.n, 'Amplop'); assert.deepEqual(Object.keys(s.tx), ['u']); assert.equal(s.tx.u.j, 0); assert.deepEqual(s.jatah, {});
});
test('persen amplop selalu ada dan jumlahnya 100', () => {
  assert.deepEqual(U.persen([2600000, 600000, 400000, 0]), ['72%', '17%', '11%', '0%']); assert.deepEqual(U.persen([1, 1, 1]), ['34%', '33%', '33%']); assert.deepEqual(U.persen([0, 0]), ['0%', '0%']); assert.deepEqual(U.persen([999, 1]), ['100%', '<1%']);
});
test('amplop Simpanan yang lama disatukan dengan Pribadi', () => {
  const lama = { env: { pokok: { id: 'pokok', n: 'Pokok', w: 'pokok', o: 0 }, pribadi: { id: 'pribadi', n: 'Pribadi', w: 'pribadi', o: 2 }, simpan: { id: 'simpan', n: 'Simpanan', w: 'simpan', o: 3, simpan: true } }, jatah: { '2026-12:pribadi': { b: '2026-12', e: 'pribadi', j: 400000, x: 0 }, '2026-12:simpan': { b: '2026-12', e: 'simpan', j: 50000, x: 0 } }, tx: { a: tx('2026-12-31', 'Kopi', 9000, 'pribadi') } };
  const s = U.rapi(lama); assert.deepEqual(U.semuaEnv(s).map(e => e.n), ['Pokok', 'Simpanan pribadi']); assert.equal(U.jatahDi(s, '2026-12', 'pribadi'), 450000); assert.equal(Object.keys(s.tx).length, 1); assert.deepEqual(U.rapi(s), s);
  const pakai = U.rapi({ ...lama, tx: { a: tx('2026-12-31', 'Tabungan', 9000, 'simpan') } }); assert.deepEqual(U.semuaEnv(pakai).map(e => e.n), ['Pokok', 'Pribadi', 'Simpanan']); // sudah dipakai mencatat: tidak diubah
  const sendiri = U.rapi(U.taruh(U.awal(), 'env', { ...U.awal().env.pribadi, n: 'Pribadi' })); assert.equal(sendiri.env.pribadi.n, 'Pribadi'); // nama yang diganti sendiri tidak dikembalikan
});
