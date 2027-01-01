# Bulanan

Uang sebulan dibagi ke amplop: Pokok, Anak, Simpanan pribadi, atau amplop buatan sendiri. Setiap pengeluaran mengurangi isi amplopnya, dan kertas di dalam amplop ikut turun.

Buka di **https://dihabibi.github.io/bulanan/**

## Yang bisa dilakukan

- **Catat dengan tulisan.** Ketik `susu 45rb, bensin 30rb`, langsung jadi dua catatan di amplop yang cocok.
- **Catat dengan suara.** Bicara seperti biasa, hasilnya bisa dicek dulu sebelum disimpan.
- **Foto nota.** Barang dan harganya dibaca di HP itu sendiri. Fotonya tidak dikirim ke mana-mana dan tidak disimpan.
- **Bulan baru memakai kategori bulan sebelumnya.** Sisa bulan lalu ikut, tetap di kategorinya masing-masing.
- **Ceklis bulanan.** Yang harus dibayar, ditransfer, atau disisihkan tiap bulan. Catatan lama bisa ditempel, kelompok dan jumlahnya dikenali sendiri. Bulan depan centangnya kosong lagi. Kalau mau, mencentang sekaligus mencatat pengeluarannya.
- **Rekap** dibandingkan bulan lalu, **unduh Excel**, **cadangan**, **kunci PIN**, dan empat pilihan warna.
- **Bagikan dengan izin.** Orang lain membuka link lalu minta akses. Sebelum diizinkan, ia tidak melihat apa pun selain nama pemilik. Pemilik mendapat email, lalu memilih amplop mana yang terlihat dan apakah orang itu boleh ikut mencatat.
- **Jalan tanpa internet.** Catatan dikirim begitu tersambung lagi.

Bisa dipakai tanpa login. Catatannya tinggal di perangkat itu sampai kamu masuk dengan Google.

## Menjalankan di komputer sendiri

```bash
npm install
npm run ocr         # sekali saja: menyiapkan pembaca nota
npm run web         # membuka aplikasinya
npm test            # uang, catatan, nota, izin database, dan sinkron
npm run build:web   # hasilnya di folder dist
```

Penyimpanan online perlu disiapkan sekali. Langkahnya ada di [docs/panduan.md](docs/panduan.md).

## Isi folder

| Tempat | Isinya |
| --- | --- |
| `src/data/uang.js` | Semua hitungan: sisa amplop, bulan baru, tutup bulan |
| `src/data/ceklis.js` | Ceklis bulanan dan pembaca catatan yang ditempel |
| `src/data/catat.js` | Mengubah tulisan atau suara jadi catatan, dan menebak amplopnya |
| `src/data/nota.js` | Mengubah teks nota jadi daftar barang |
| `src/alat/` | Kamera, pembaca nota, suara, unduh berkas |
| `src/cloud/` | Login, sinkron, dan permintaan akses |
| `src/screens/` | Layar aplikasi |
| `src/ui/` | Amplop, tombol, animasi |
| `supabase/bulanan.sql` | Tabel, aturan izin, dan email |

Dibuat dengan React Native (Expo) dan React Native Web, disimpan di Supabase, dipasang di GitHub Pages.
