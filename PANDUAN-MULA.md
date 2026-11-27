# Panduan setup Semester Hub (Bahasa Melayu)

Aplikasi ini menggunakan tiga servis:

- **GitHub Pages** — tempat website dipaparkan.
- **Supabase Database** — simpan semester, course, task dan notes.
- **Supabase Storage** — simpan fail PDF, gambar dan attachment secara private.

**Semua data tugasan berada di cloud.** Tiada Google Drive atau database local disk. Browser hanya memegang sesi login seperti website biasa.

## LANGKAH 1 — Buat database Supabase

1. Buka https://supabase.com/dashboard dan daftar / login.
2. Klik **New project**, isi nama project dan password database, pilih region, kemudian create.
3. Bila project sudah siap, pergi **SQL Editor** → **New query**.
4. Buka fail `supabase/schema.sql` yang ada dalam folder projek ini. Copy semua SQL → paste di SQL Editor → klik **Run**.
5. Buka **Project Settings → API Keys**. Ambil **Project URL** dan **publishable key / anon key** sahaja. Jangan guna `service_role` atau `secret` key.

## LANGKAH 2 — Push ke GitHub

1. Buka https://github.com/new dan buat repository bernama `semester-hub`. Pilih **Public** untuk GitHub Pages percuma. Jangan pilih "Initialize with README" jika nak terus guna `git push` daripada folder ini.
2. Extract folder ZIP aplikasi ini ke mana-mana folder pada komputer untuk **upload kod sahaja**. Data aplikasi nanti tidak akan disimpan dalam folder ini.
3. Buka folder tersebut dengan **VS Code** → Terminal → New Terminal.
4. Jalankan arahan berikut (ganti `USERNAME` dengan username GitHub):

```powershell
git init
git add .
git commit -m "Initial Semester Hub"
git branch -M main
git remote add origin https://github.com/USERNAME/semester-hub.git
git push -u origin main
```

## LANGKAH 3 — Sambung database pada website

1. Buka repo GitHub → **Settings → Secrets and variables → Actions**.
2. Klik **New repository secret**, tambah dua item ini:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | URL Supabase project tadi |
| `VITE_SUPABASE_ANON_KEY` | Publishable/anon key Supabase tadi |

3. Buka **Settings → Pages** → **Build and deployment → Source: GitHub Actions**.
4. Buka tab **Actions**, pilih `Deploy Semester Hub to GitHub Pages`. Kalau belum berjalan, klik **Run workflow**.
5. Website akan keluar di `https://USERNAME.github.io/semester-hub/` selepas GitHub Actions berjaya deploy.
6. Di Supabase, buka **Authentication → URL Configuration**. Set **Site URL** kepada URL website tadi dan tambah URL itu dalam **Redirect URLs**.

## LANGKAH 4 — Mula guna

1. Open URL GitHub Pages.
2. Klik **Create an account**, sign up email dan password, kemudian confirm email jika diperlukan.
3. Dashboard kosong **My Semester** akan muncul. Klik **Semester settings** untuk tukar nama kepada Semester 5, tarikh mula sebenar dan jumlah minggu.
4. Klik **Add course** dan masukkan course code, contohnya `CSC580`.
5. Klik **New task**. Selepas create task, boleh upload file PDF/imej atau masukkan link.
6. Untuk buat navigation baru klik `+` di bahagian **MY PAGES**. Untuk subnavigation hover pada page sedia ada dan klik `+`.

## Fitur penting

- Current week auto ikut tarikh mula semester yang anda masukkan.
- Click nombor Week untuk filter tugasan mengikut minggu.
- Klik icon filter atas table → semua column boleh ditapis, termasuk `Past due`.
- Klik task untuk edit, upload attachment, atau tambah external link.
- Klik `Save` pada halaman notes selepas edit.
- Boleh tambah semester lain, course lain dan banyak tugasan.
- Data cloud disimpan di Supabase dan kekal selepas refresh atau tukar device.

## Kalau website nampak “Preview mode”

Maksudnya GitHub Actions tidak mendapat `VITE_SUPABASE_URL` atau `VITE_SUPABASE_ANON_KEY` semasa build. Periksa nama GitHub secrets dan jalankan semula workflow. Semua perubahan dalam Preview mode ialah **sementara** dan akan hilang bila refresh. Jangan masukkan data sebenar di Preview mode.

**Nota:** Website ini bukan 100% replika Notion. Ia inspirasi daripada layout Notion, direka khusus untuk tracker semester. Notes masih plain text dan Calendar merupakan agenda list, bukan monthly calendar grid.
