# Menyiapkan penyimpanan online

Bulanan punya proyek Supabase sendiri. Panduan ini dipakai kalau suatu saat perlu menyiapkannya dari awal, misalnya di proyek baru.

## 1. Buat proyek dan tabelnya

1. Di [Supabase](https://supabase.com/dashboard) tekan **New project**. Pilih wilayah **Southeast Asia (Singapore)**, buat kata sandi database, dan simpan di tempat aman.
2. Buka berkas [`supabase/bulanan.sql`](../supabase/bulanan.sql), lalu tekan ikon salin di kanan atas isi berkas.
3. Buka **SQL Editor**, tempel, lalu tekan **Run**. Kalau ada peringatan, tekan **Run query**.
4. Berhasil kalau di bawahnya muncul **Bulanan sudah siap**. Kalau yang muncul tulisan merah, berarti tabelnya belum jadi sama sekali.

Berkasnya aman dijalankan ulang.

## 2. Alamat

Di **Authentication**, buka **URL Configuration**. Isi dua tempat ini dengan alamat yang sama, termasuk garis miring di belakang:

```
https://dihabibi.github.io/bulanan/
```

- **Site URL**, lalu **Save changes**.
- **Redirect URLs**, tekan **Add URL**, lalu **Save URLs**.

## 3. Login Google

1. Buka [Google Cloud, halaman Clients](https://console.cloud.google.com/auth/clients), tekan **Create client**, dan pilih **Web application**.
2. Di **Authorized redirect URIs** isi `https://KODE-PROYEK.supabase.co/auth/v1/callback`. Kode proyek terlihat di alamat halaman Supabase.
3. Tekan **Create**.
4. Di Supabase buka **Authentication**, **Sign In / Providers**, **Google**. Nyalakan, tempel Client ID dan Client secret, lalu **Save**.

## 4. Sambungkan aplikasinya

Di Supabase buka **Project Settings**, **API Keys**. Salin alamat proyek dan kunci `sb_publishable_...` ke `src/cloud/config.js`.

## 5. Email saat ada yang minta akses (boleh dilewati)

1. Masuk dulu sekali ke Bulanan dengan akun Google yang emailnya sama dengan email pendaftaran Resend.
2. Di [Resend](https://resend.com/api-keys) buat kunci baru dengan izin **Sending access**.
3. Di SQL Editor jalankan ini, dengan kuncimu di antara tanda petik:

   ```sql
   select public.email_pasang('re_...');
   ```

4. Sekitar 10 detik kemudian jalankan `select public.email_cek();`. Harus tertulis **terkirim**.
5. Hapus kueri langkah 3 dari daftar di kiri, karena kuncinya tertulis di situ. Yang dipakai Bulanan tersimpan terenkripsi di Vault.

Pengirim percobaan Resend, `onboarding@resend.dev`, hanya mengirim ke email yang dipakai mendaftar Resend. Untuk mengirim ke pemilik catatan lain, daftarkan domain sendiri di Resend, lalu ganti alamat pengirim di `supabase/bulanan.sql`. Email yang gagal tidak menghalangi permintaannya: permintaan tetap muncul di aplikasi.

Untuk berhenti: `select public.email_matikan();`

## Kalau ada masalah

| Yang terlihat | Artinya |
| --- | --- |
| Kode masalah **PGRST205** atau **PGRST202** di halaman Bagikan | Tabelnya belum ada. Ulangi langkah 1 |
| "Login Google belum dinyalakan" | Ulangi langkah 3 |
| Google menulis **redirect_uri_mismatch** | Alamat di langkah 3 nomor 2 belum sama persis, atau baru saja disimpan. Tunggu 5 menit |
| Sesudah login mendarat di halaman lain | Periksa langkah 2 |

## Yang tidak boleh dibagikan

Alamat proyek dan kunci publik (`sb_publishable_...`) memang terlihat di situs, dan itu aman karena izinnya dijaga database. Yang tidak boleh masuk ke repo atau dikirim ke siapa pun: `sb_secret_...`, `service_role`, kata sandi database, Client secret Google, dan kunci Resend (`re_...`).
