// Ceklis bulanan: membaca catatan yang ditempel, menyusun, dan mencentang. Semua nama dan angka di sini karangan.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as U from '../src/data/uang.js';
import { bacaCeklis, belumJumlah, centang, daftarCeklis, kelompokkan, simpanCeklis, tambahCeklis } from '../src/data/ceklis.js';
import { excel } from '../src/data/xlsx.js';

const CATATAN = `Ceklis bulanan

Mandiri => 150.000 + 90.000 = 240.000

150.000 Internet rumah
90.000 Arisan Bu Wati


TF ke Dana => 5.000.000 - 240.000 = 4.760.000


Dana =>

• Transfer

1.500.000 Transfer ke Raka (500.000 jajan + 1.000.000 umum)
35.000 kuota Sinta

• Topup ke Toko = 260.500

200.500 Popok (Uang Raka)
60.000 Sabun

• Simpan di Dana

1.200.000 Kontrakan (tanggal 1)
300.000 listrik`;
const ringkas = l => l.map(x => [x.g, x.s, x.n, x.j].join('|')), B = '2027-01', KINI = '2027-01-12';

test('membaca catatan: kelompok, bagian, jumlah, keterangan, tanggal', () => {
  const { items, beda } = bacaCeklis(CATATAN); assert.deepEqual(ringkas(items), ['Mandiri||Internet rumah|150000', 'Mandiri||Arisan Bu Wati|90000', 'Mandiri||TF ke Dana|4760000', 'Dana|Transfer|Transfer ke Raka|1500000', 'Dana|Transfer|Kuota Sinta|35000', 'Dana|Topup ke Toko|Popok|200500', 'Dana|Topup ke Toko|Sabun|60000', 'Dana|Simpan di Dana|Kontrakan|1200000', 'Dana|Simpan di Dana|Listrik|300000']);
  assert.deepEqual(beda, []); assert.equal(items[3].k, '500.000 jajan + 1.000.000 umum'); assert.equal(items[5].k, 'Uang Raka'); assert.deepEqual([items[7].t, items[7].k], [1, '']);
  assert.deepEqual(bacaCeklis(CATATAN.replace('= 260.500', '= 270.500')).beda, [{ n: 'Topup ke Toko', tulis: 270500, hitung: 260500 }]);
});
test('membaca bentuk catatan lain', () => {
  const r = t => ringkas(bacaCeklis(t).items);
  assert.deepEqual(r('- Listrik 300rb\n- Air 80rb\n- Internet 1,2jt'), ['||Listrik|300000', '||Air|80000', '||Internet|1200000']);
  assert.deepEqual(r('[ ] Listrik = Rp300.000\n[x] Air = Rp 80.000\n[ ] Bayar pajak'), ['||Listrik|300000', '||Air|80000', '||Bayar pajak|0']);
  assert.deepEqual(r('Rumah:\nListrik 300.000\nAir 80.000\n\nAnak:\nSPP 250.000'), ['Rumah||Listrik|300000', 'Rumah||Air|80000', 'Anak||SPP|250000']);
  assert.deepEqual(r('Rumah\nListrik 300.000\nGanti galon\nAir 80.000'), ['Rumah||Listrik|300000', 'Rumah||Ganti galon|0', 'Rumah||Air|80000']);
  assert.deepEqual(r('Beli 2 pak tisu 15.000\n3 galon'), ['||Beli 2 pak tisu|15000', '||3 galon|0']); assert.deepEqual(r('Siram tanaman'), ['||Siram tanaman|0']); assert.deepEqual(r('  \n\n'), []);
});
test('uang pindah antar kelompok tidak dihitung dua kali', () => {
  const k = kelompokkan(bacaCeklis(CATATAN).items); assert.deepEqual(k.map(x => [x.g, x.j, x.masuk]), [['Mandiri', 240000, 0], ['Dana', 3295500, 4760000]]); assert.deepEqual(k[1].bagian.map(p => p.j), [1535000, 260500, 1500000]); assert.equal(belumJumlah(bacaCeklis(CATATAN).items), 3535500);
});
test('mencentang: kosong lagi bulan depan, dan hanya yang diberi amplop yang mengurangi uang', () => {
  let st = U.mulaiBulan(U.awal(), B, { masuk: 5000000, jatah: { pokok: 2000000, anak: 500000, pribadi: 500000 } }); st = tambahCeklis(st, bacaCeklis(CATATAN).items, B); const l = () => daftarCeklis(st, B), cari = n => l().find(x => x.n === n), sisa = () => U.ringkas(st, B, KINI).sisa;
  assert.equal(l().length, 9); assert.equal(daftarCeklis(st, '2026-12').length, 0); assert.deepEqual(U.rapi(st), st); st = centang(st, cari('Internet rumah'), B, KINI); assert.ok(cari('Internet rumah').lunas); assert.equal(sisa(), 3000000); assert.deepEqual(U.txDi(st, B).map(t => t.c), ['gaji']); assert.equal(U.semuaTx(st).length, 1);
  st = simpanCeklis(st, { ...st.tagihan[cari('Internet rumah').id], e: 'pokok' }, B); assert.equal(sisa(), 2850000); // dicatat belakangan: langsung ikut berkurang
  st = centang(st, cari('Listrik'), B, KINI); assert.equal(sisa(), 2850000); assert.ok(!daftarCeklis(st, '2027-02').some(x => x.lunas)); st = centang(st, cari('Internet rumah'), B, KINI); assert.equal(sisa(), 3000000); assert.equal(belumJumlah(l()), 3535500 - 300000);
  const d = simpanCeklis(st, { n: 'Galon', j: 20000, e: U.CEKLIS, t: 0, g: 'Mandiri', s: '' }, B); assert.deepEqual(kelompokkan(daftarCeklis(d, B))[0].bagian[0].l.map(x => x.n).slice(-1), ['Galon']); assert.equal(daftarCeklis(tambahCeklis(st, [{ n: 'Baru', j: 0, g: '', s: '', k: '', t: 0 }], B, true), B).length, 1);
  assert.ok(excel(st, KINI).length > 1000);
});
