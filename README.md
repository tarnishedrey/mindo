# Mindo: Mind and Do

Web app mobile untuk menemukan teman belajar yang cara belajarnya cocok. Dibuat oleh Team TORIDIWAN untuk STACK 2026 (GDGoC ITB), Case 1: Smarter Campus and Learning.

**Alur inti**

1. Masuk dengan akun Google kampus (email `.ac.id`). Akun Google pribadi otomatis ditolak.
2. Isi profil (kampus, kota, prodi, mata kuliah), lalu pilih waktu luang.
3. Isi kuis 10 pertanyaan untuk mendapatkan *study personality*.
4. Pilih **Study Mood** hari ini (Fokus tenang, Diskusi aktif, Kejar target, Santai, atau Butuh penjelasan).
5. Lihat rekomendasi teman belajar yang diurutkan berdasarkan skor kecocokan dan mood hari ini. Jangkauan bisa dipilih: Kampusku, Kotaku, atau Semua kampus.
6. Kirim ajakan belajar. Setelah diterima, kalian bisa chat dan mengirim ajakan sesi belajar.
7. Setiap ajakan sesi membawa **Study Pact**: aturan sesi yang disusun dari perbedaan kebiasaan kalian. Keduanya bisa mengubah atau menyetujuinya.
8. Setelah belajar, keduanya **check-in** (rating kenyamanan, pact dijalankan atau tidak, aturan yang membantu). Hari ketika kalian berdua check-in menambah **streak** dan XP **Mondy**, peliharaan yang dirawat berdua.

## Menjalankan di laptop

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Tanpa pengaturan apa pun, aplikasi berjalan dalam **mode demo**:

- Semua data disimpan di browser.
- Sudah ada 14 mahasiswa contoh yang fiktif dan diberi label *Contoh*.
- Mahasiswa contoh otomatis menerima ajakan, membalas chat, menyetujui Study Pact, dan ikut check-in.

## Struktur kode

| Bagian | Isi |
|---|---|
| `src/lib/quiz.ts` | 10 pertanyaan kuis, 5 dimensi kebiasaan, dan nama study personality |
| `src/lib/mood.ts` | Daftar Study Mood dan tabel kecocokan antar mood |
| `src/lib/matching.ts` | Algoritma skor kecocokan (lihat di bawah) |
| `src/lib/pact.ts` | Penyusun aturan Study Pact dari perbedaan dua mahasiswa |
| `src/lib/streak.ts` | Streak berpasangan, XP, level, dan ekspresi Mondy |
| `src/lib/*.test.ts` | Unit test (`npm test`) |
| `src/lib/data/` | Akses data: `supabaseRepo.ts` (backend asli) dan `demoRepo.ts` (mode demo) |
| `src/lib/sampleProfiles.json` | Data mahasiswa contoh (fiktif) |
| `src/app/` | Halaman: `home`, `discover`, `mood` (teman satu mood), `connections`, `chat/[id]`, `mondy`, `me`, `onboarding`, `profile/[id]` |
| `src/components/Mondy.tsx` | Gambar Mondy (4 ekspresi dan versi mengintip) |
| `src/components/icons.tsx` | Ikon navigasi dan ikon mood dari desain Figma |
| `supabase/schema.sql` | Skema lengkap untuk project baru: tabel, aturan keamanan (RLS), dan trigger mahasiswa contoh |
| `supabase/migrations/` | Perubahan untuk database yang sudah berjalan |
| `scripts/seed.mjs` | Mengisi mahasiswa contoh dan akun demo juri ke Supabase |

## Algoritma matching

Skor dasar (0–100) dihitung dari tiga bagian:

| Bagian | Bobot | Cara hitung |
|---|---|---|
| Kebiasaan belajar | 60% | Tiap dimensi bernilai −1 sampai 1. Hasilnya `1 − rata-rata selisih / 2`. |
| Waktu luang | 30% | Jumlah waktu luang yang sama. 3 atau lebih dihitung penuh. |
| Mata kuliah | 10% | Jumlah mata kuliah yang sama. 2 atau lebih dihitung penuh. |

Lima dimensinya: suasana (tenang ↔ diskusi), cara kerja (mandiri dulu ↔ bareng dari awal), ritme sesi (terencana ↔ mengalir), waktu (pagi–siang ↔ malam), dan mode (online ↔ tatap muka). Jawaban kuis lama (8 soal) tetap terbaca; dimensi ritme dilewati saat membandingkannya.

Kalau dua mahasiswa sama-sama memilih mood hari ini, skor akhirnya `85% × skor dasar + 15% × kecocokan mood`. Kalau salah satu belum memilih, skor dasar dipakai apa adanya. Bobot bisa diubah di `weights` dan `moodWeight` dalam `matching.ts`. Matching tidak memakai AI.

## Study Pact dan Mondy

`suggestPact` di `pact.ts` membaca perbedaan dua mahasiswa dan mood hari ini, lalu memilih paling banyak 4 aturan. Contoh: satu suka tenang dan satu suka diskusi menghasilkan format *sandwich* 25–10–25; satu terencana dan satu mengalir menghasilkan "si perencana pegang 3 target". Aturan yang dipilih "membantu" saat check-in diutamakan di pact berikutnya.

Streak dihitung per pasangan: jumlah hari berturut-turut (sampai hari ini atau kemarin) ketika keduanya check-in. XP: +2 per check-in, +10 kalau keduanya check-in di hari yang sama, +5 kalau keduanya menjalankan pact. Level naik setiap 50 XP. Ekspresi Mondy: 0 hari netral, 1 hari mengedip, 2 hari senang, 3 hari atau lebih jatuh cinta.

Tampilan mengikuti desain Figma tim (warna, Mondy, ikon mood, kartu, dan navigasi), dengan teks yang memenuhi kontras WCAG AA. Mondy dan logo berupa SVG di `public/mondy/` dan `public/brand/`; ikon ada di `src/components/icons.tsx`.

## Laporan dan blokir

Di profil atau chat seseorang, tombol **⋯** membuka dua pilihan:

- **Laporkan:** pilih alasan (spam, pelecehan, konten tidak pantas, akun palsu, atau lainnya), tulis keterangan singkat bila perlu, dan pilih apakah orang itu langsung diblokir. Laporan masuk ke tabel `reports` dan hanya bisa dibaca pelapor dan tim lewat dashboard Supabase.
- **Blokir:** kedua akun saling tidak terlihat di rekomendasi dan profil, ajakan baru ditolak, serta chat dan streak ditutup. Orang yang diblokir tidak diberi tahu.

Aturan ini dijaga di database (RLS dan fungsi `block_user`, `unblock_user`, `my_blocks`), bukan hanya di tampilan. Blokir bisa dibuka lagi dari **Profile → Akun diblokir**; riwayat chat lama tidak dikembalikan.

## Animasi dan performa

Animasi dibuat dengan CSS di `globals.css` (masuk halaman, daftar bertahap, sheet yang naik-turun, Mondy melompat saat streak atau level naik, cincin skor dan bar XP yang terisi, skeleton saat memuat). Semuanya mati otomatis kalau perangkat memakai pengaturan *reduce motion*.

Hal yang membuat aplikasi lebih cepat:

- `src/lib/store.ts` menyimpan data (koneksi, profil, aktivitas, pesan) di memori dan memuat ulang di belakang layar, sehingga pindah tab tidak memanggil server lagi. Profil diambil sekaligus dalam satu permintaan.
- Supabase client baru dimuat saat dibutuhkan, sehingga JavaScript awal setiap halaman turun sekitar 60 kB.
- Satu file font Inter variabel yang di-*preload* menggantikan empat file font.
- SVG Mondy dan logo dioptimalkan dengan svgo.
- Migrasi `004_faster_policies.sql` menambah indeks dan menulis ulang aturan RLS supaya dicek sekali per query, bukan per baris.

## Memasang backend Supabase

1. Buat project gratis di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, tempel seluruh isi `supabase/schema.sql`, lalu klik **Run**. Untuk database yang sudah dibuat dengan versi lama, jalankan file di `supabase/migrations/` secara berurutan (aman dijalankan ulang).
3. Buka **Authentication → URL Configuration**. Isi **Site URL** dengan alamat web kalian (misalnya `https://mindo.vercel.app`).
4. Buat file `.env.local` (jangan di-commit):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   NEXT_PUBLIC_DEMO_EMAIL=juri@demo.mindo.test
   NEXT_PUBLIC_DEMO_PASSWORD=pilih-sandi-demo
   ```

   URL dan anon key ada di **Project Settings → API**.
5. Isi mahasiswa contoh dan akun demo juri. Jalankan sekali dari laptop:

   ```bash
   SUPABASE_URL=https://xxxx.supabase.co \
   SUPABASE_SERVICE_ROLE_KEY=<service_role key> \
   DEMO_PASSWORD=pilih-sandi-demo \
   node scripts/seed.mjs
   ```

   ⚠️ **service_role key melewati semua aturan keamanan.** Pakai hanya di terminal laptopmu. Jangan taruh di `.env.local`, Vercel, GitHub, atau chat.

## Mengaktifkan login Google

1. Buka [Google Cloud Console](https://console.cloud.google.com/), lalu buat project baru (misalnya `mindo`).
2. Buka **APIs & Services → OAuth consent screen**:
   - pilih **External**;
   - isi nama aplikasi `Mindo` dan email kontak;
   - simpan, lalu klik **Publish app**. Kalau masih dalam mode *Testing*, hanya akun yang didaftarkan sebagai test user yang bisa login.
3. Buka **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - **Application type:** Web application.
   - **Authorized redirect URIs:** `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Salin **Client ID** dan **Client secret**. Di Supabase, buka **Authentication → Sign In / Providers → Google**, nyalakan, lalu tempel keduanya.
5. Di Supabase, buka **Authentication → URL Configuration**:
   - **Site URL:** isi dengan alamat web kalian.
   - **Redirect URLs:** tambahkan `http://localhost:3000/**` dan `https://<domain-vercel>/**`.

Batasan `.ac.id` dicek di dua tempat: aplikasi langsung mengeluarkan akun non-kampus, dan aturan database (RLS) menolak profil tanpa email `.ac.id`. Sebagian kampus membatasi akun Google mahasiswanya agar tidak bisa login ke aplikasi luar, jadi uji dulu dengan akun kampusmu sendiri.

## Deploy ke Vercel

1. Push repo ini ke GitHub.
2. Di [vercel.com](https://vercel.com), pilih **Add New → Project**, lalu import repo-nya.
3. Di **Environment Variables**, isi empat variabel `NEXT_PUBLIC_...` dari langkah sebelumnya.
4. Klik **Deploy**.

Kalau variabel Supabase dikosongkan, hasil deploy berjalan dalam mode demo. Mode ini bisa dipakai sebagai cadangan kalau backend bermasalah.

## Akun demo untuk juri

Di halaman depan ada tombol **"Masuk sebagai juri (akun demo)"**, karena juri tidak punya akun kampus `.ac.id`. Tombol ini masuk ke `juri@demo.mindo.test` memakai sandi dari `NEXT_PUBLIC_DEMO_PASSWORD`. Domain `demo.mindo.test` diizinkan khusus untuk akun ini dan akun mahasiswa contoh.

Skrip seed memberi akun juri riwayat belajar dengan Nadia Putri (mahasiswa contoh): satu sesi dengan Study Pact yang sudah disepakati, check-in dua hari terakhir (streak 2), satu ajakan sesi besok yang menunggu persetujuan, dan satu ajakan pertemanan dari Bima. Saat juri check-in hari itu, Nadia ikut check-in otomatis dan streak menjadi 3. Karena streak bergantung pada tanggal, **jalankan seed lagi sehari sebelum penjurian**.

## Kejujuran data

Semua mahasiswa contoh di aplikasi ini **fiktif** dan selalu ditampilkan dengan label *Contoh*. Jangan menyebut mereka sebagai pengguna nyata di presentasi atau laporan.
