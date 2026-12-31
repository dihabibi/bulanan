# Menyiapkan penyimpanan online

Bulanan memakai proyek Supabase yang sama dengan Trah. Login Google dan email yang sudah jalan di Trah ikut terpakai, jadi yang perlu dilakukan hanya dua langkah.

## 1. Buat tabelnya

1. Buka berkas [`supabase/bulanan.sql`](../supabase/bulanan.sql) di GitHub, lalu tekan tombol **Copy raw file** (dua kotak bertumpuk, di kanan atas isi berkas).
2. Buka [SQL Editor di proyek Trah](https://supabase.com/dashboard/project/yonaipnuapjsmzfubijd/sql/new). Kotaknya harus kosong.
3. Tempel, lalu tekan **Run**.
4. Kalau muncul peringatan bahwa perintahnya mengubah tabel, tekan **Run this query**.
5. Berhasil kalau di bawahnya muncul tulisan **Bulanan sudah siap**. Kalau yang muncul tulisan merah, berarti tabelnya belum jadi sama sekali.

Semua nama di berkas itu diawali `bln_`, jadi data Trah tidak tersentuh. Berkasnya aman dijalankan ulang.

## 2. Daftarkan alamatnya

1. Di Supabase buka **Authentication**, lalu **URL Configuration**.
2. Di bagian **Redirect URLs** tekan **Add URL**.
3. Isi persis seperti ini, termasuk garis miring di belakang:

   ```
   https://dihabibi.github.io/bulanan/
   ```

4. Tekan **Save URLs**.

Jangan ubah **Site URL**. Itu milik Trah.

Kalau sesudah login Google kamu mendarat di Trah, berarti alamat ini belum terdaftar.

## Mencoba

1. Buka https://dihabibi.github.io/bulanan/ dan tekan **Masuk dengan Google**.
2. Isi uang masuk, tekan **Mulai**.
3. Buka **Lainnya**, lalu **Bagikan catatan**, dan tekan **Salin**.
4. Buka link itu dengan akun Google lain, lalu tekan **Minta akses**.
5. Di akunmu muncul permintaannya, dan emailnya masuk.

## Kalau email tidak masuk

Jalankan ini di SQL Editor:

```sql
select public.mail_status();
```

- Email dikirim lewat kunci Resend yang sudah disimpan untuk Trah (bernama `trah_resend`).
- Pengirim percobaan Resend, `onboarding@resend.dev`, hanya mengirim ke email yang dipakai mendaftar Resend. Untuk mengirim ke pemilik catatan lain, daftarkan domain sendiri di Resend, lalu ganti alamat pengirim di `supabase/bulanan.sql`.
- Email yang gagal tidak menghalangi permintaannya. Permintaan tetap muncul di aplikasi.

## Yang tidak boleh dibagikan

Alamat proyek dan kunci publik (`sb_publishable_...`) memang terlihat di situs, dan itu aman karena izinnya dijaga database. Yang tidak boleh masuk ke repo atau dikirim ke siapa pun: `sb_secret_...`, `service_role`, kata sandi database, Client secret Google, dan kunci Resend (`re_...`).
