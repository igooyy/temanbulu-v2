# Temanbulu

> *Setiap bulu berhak punya rumah.*

Papan informasi publik bergaya editorial untuk **adopsi**, **foster**, dan **laporan darurat** kucing serta anjing di Indonesia — **tanpa login** (zero friction).

## Fitur Utama

- **Beranda Editorial**: Loader tirai singkat, hero interaktif dengan objek kucing yang bisa diseret, statistik langsung dari Supabase, filter kota/jenis/status tersinkron ke URL, serta tampilan **Grid Kartu** dan **Tabel Editorial** dengan pratinjau foto melayang.
- **Pojok Main (Playground)**:
  - Kotak fisika (`matter-js`, dimuat dinamis saat mendekati viewport) dengan bentuk bertema hewan yang bisa diseret dan dilempar.
  - Pengalih warna aksen (Color Switcher) yang mengubah seluruh situs secara langsung dan tersimpan di `localStorage`.
  - Pembuat Poster Adopsi SVG yang bisa diunduh sebagai PNG untuk dibagikan ke Instagram Story atau WhatsApp.
- **Posting Cepat Tanpa Login**: Kompresi foto otomatis ke WebP/JPEG (`<= 300 KB`), validasi kota Indonesia, normalisasi nomor WhatsApp (`628...`), PIN 4 digit yang di-hash `bcrypt` di database, anti-spam honeypot & jeda 60 detik.
- **Keamanan Produksi (Supabase)**:
  - Pengunjung anonim tidak pernah bisa membaca kolom sensitif (`pin_hash`, `failed_attempts`, `locked_until`, `report_count`, `is_hidden`).
  - Semua aksi tulis/ubah/hapus lewat fungsi RPC `SECURITY DEFINER`.
  - Pembatasan percobaan PIN (terkunci 15 menit setelah 5 kali salah).
  - Penyembunyian otomatis setelah 3 kali laporan.

## 1. Setup Supabase

1. Buat project baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** lalu jalankan seluruh isi file `supabase/schema.sql`.
3. Buka **Project Settings → API** lalu salin:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public key` → `VITE_SUPABASE_ANON_KEY`
4. Pastikan bucket Storage `pet-images` terbuat (otomatis dibuat oleh `schema.sql`).

## 2. Jalankan Lokal

```bash
npm install
cp .env.example .env
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env
npm run dev
```

Build produksi:

```bash
npm run build
npm run preview
```

## 3. Deploy ke Vercel

1. Impor repositori ke Vercel.
2. Pilih Framework Preset **Vite**, Build Command `npm run build`, Output Directory `dist`.
3. Tambahkan Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. File `vercel.json` sudah mengatur SPA rewrite semua rute ke `index.html`.

## 4. Daftar Uji Manual

1. Posting laporan baru dengan 3 foto → pastikan sukses dan ukuran tiap file di Storage `<= 400 KB`.
2. Coba baca kolom `pin_hash` dari browser/anon key → harus ditolak oleh Postgres.
3. Masukkan PIN salah 5 kali berturut-turut → harus mengembalikan status `locked` selama 15 menit.
4. Tandai postingan sebagai sudah teradopsi dengan PIN benar → status berubah menjadi `adopted` dan tombol WhatsApp berganti pesan hangat.
5. Hapus postingan dengan PIN benar → data terhapus dari tabel `posts`.
6. Laporkan postingan sebanyak 3 kali (dari 3 browser/incognito berbeda) → `is_hidden` otomatis menjadi `true`.

## 5. Saran Pengembangan

1. **Pembersihan otomatis Storage**: Jadwalkan Edge Function harian untuk menghapus file di `pet-images` yang sudah tidak direferensikan baris mana pun di `public.posts`.
2. **Pencarian peta & radius terdekat**: Simpan koordinat opsional atau integrasikan tautan kota/kecamatan untuk filter berbasis jarak.
3. **Panel moderasi privat**: Tambahkan tampilan khusus moderator (dengan Supabase Auth) untuk meninjau postingan yang disembunyikan oleh laporan komunitas.
