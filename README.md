# Antarfile — Website Kirim File Antar Perangkat

Website pribadi untuk upload file dari laptop, lalu download dari HP (atau sebaliknya), menggunakan **Next.js + Vercel Private Blob**. Tidak perlu database atau storage dari provider lain.

## Fitur
- File format apa pun, pilihan banyak file sekaligus, drag & drop
- Upload langsung dari browser ke Vercel Blob (tidak melewati limit body 4.5 MB serverless function)
- Multipart upload otomatis untuk file >100 MB, progress per file
- Storage **Private**, login password dengan cookie HttpOnly bertanda tangan
- Daftar semua file, cari, urutkan, unduh, dan hapus
- Signed URL download hanya berlaku 5 menit
- Responsive untuk desktop dan mobile

## Cara deploy ke Vercel

1. Ekstrak ZIP. Kamu dapat deploy lewat **Vercel CLI tanpa GitHub**, menggunakan Terminal pada folder `antarfile-vercel`:

   ```bash
   npm install
   npx vercel login
   npx vercel
   ```

   Ikuti pertanyaan terminal, pilih akun dan buat project baru. Ini akan menghasilkan deployment awal yang mungkin belum berfungsi sampai environment variables dan storage disiapkan.

   **Alternatif**: upload isi folder ini ke GitHub sebagai repository (bukan ZIP-nya), lalu di [vercel.com](https://vercel.com/) klik **Add New → Project** dan pilih repo tersebut.
2. Di dashboard [Vercel](https://vercel.com/), buka project yang baru dibuat.
3. Masuk ke **Settings → Environment Variables** dan buat:
   - `SITE_PASSWORD` = password yang panjang dan unik, misalnya kombinasi 20+ karakter.
   - `SESSION_SECRET` = kunci acak 64 karakter heksadesimal. Buat dengan `openssl rand -hex 32`, atau generator acak yang aman. Jangan sama dengan password.
4. Klik **Storage → Create Database / Create Storage → Blob → Private**, lalu **Connect** ke project ini. Pastikan **Add a read-write token env var** dicentang sehingga `BLOB_READ_WRITE_TOKEN` dibuat otomatis. Pilih environment Production (dan Development/Preview jika diinginkan).
5. Setelah environment variables dan Blob sudah terhubung, deploy ulang dari dashboard (**Redeploy**) atau jalankan `npx vercel --prod` dari folder project untuk deployment produksi.
6. Buka URL `https://nama-project.vercel.app` pada laptop dan HP, lalu masukkan password yang sama.

> Penting: buat store **Private**, bukan Public. Jangan pernah menaruh nilai `BLOB_READ_WRITE_TOKEN`, `SESSION_SECRET`, atau `SITE_PASSWORD` di file kode atau variable yang diawali `NEXT_PUBLIC_`.

### Jalankan di komputer (opsional)

```bash
npm install
cp .env.example .env.local
# isi SITE_PASSWORD dan SESSION_SECRET dengan nilai sungguhan
# ambil variabel Vercel Blob dengan Vercel CLI: vercel link && vercel env pull .env.local
npm run dev
```

> Jika menjalankan `vercel env pull .env.local`, periksa kembali agar `SITE_PASSWORD` dan `SESSION_SECRET` juga tersedia. Callback upload dari Vercel Blob tidak dapat memanggil `localhost`, tapi file tetap dapat di-list berdasarkan Blob storage; uji penuh lebih mudah pada deployment Vercel.

## Batas & biaya

- Vercel Blob mendukung file maksimum **5 TB per file** secara teknis. Untuk >100 MB gunakan multipart (sudah otomatis).
- Paket **Hobby gratis memiliki alokasi storage 1 GB**, dan 10 GB Blob Data Transfer per bulan, serta kuota operasi. Jika kuota tercapai, akses Blob dapat terhenti sampai periode berganti. Artinya file 5 GB tidak bisa disimpan pada Hobby gratis hanya karena batas teknisnya 5 TB.
- Private Blob + signed URL: download besar langsung dari Blob (bukan proxy serverless).
- Karena URL bertanda tangan berlaku 5 menit, jangan bagikan URL signed download jika ingin file tetap privat.
- Tidak ada jaminan bisa upload semua file pada semua kondisi: perangkat/browser, bandwidth, sisa kuota, batas request/operasi Vercel, dan tipe file yang ditolak oleh layanan tetap bisa memengaruhi transfer.

Dokumentasi resmi:
- https://vercel.com/docs/vercel-blob/client-upload
- https://vercel.com/docs/vercel-blob/private-storage
- https://vercel.com/docs/vercel-blob/usage-and-pricing
- https://vercel.com/changelog/signed-urls-are-now-available-for-vercel-blob

## Catatan keamanan

- Ini aplikasi **satu vault dengan satu password bersama**, cocok untuk penggunaan pribadi, bukan multi-user organisasi.
- Auth dicek pada endpoint upload, daftar file, hapus, dan pembuatan link download. Cookie HttpOnly bertanda tangan dengan masa 14 hari.
- Gunakan password kuat karena belum ada rate limiting login terdistribusi. Aktifkan Vercel WAF / rate limit bila akan membuka website untuk banyak pengguna.
- File tidak dienkripsi end-to-end. Vercel sebagai penyedia storage memegang data yang disimpan. Jangan jadikan ini satu-satunya backup file penting.
- Perbarui `SITE_PASSWORD` untuk mengakhiri semua sesi sebelumnya (karena signature session memakai hash password).

## Struktur

- `app/page.jsx` antarmuka website
- `app/globals.css` desain dan responsivitas
- `app/api/login`, `logout`, `session` autentikasi
- `app/api/upload` penerbit token untuk direct upload ke private Blob
- `app/api/files` daftar/hapus file
- `app/api/download-link` membuat URL unduh bertanda tangan selama 5 menit
- `lib/auth.js`, `lib/files.js` helper keamanan/filename
