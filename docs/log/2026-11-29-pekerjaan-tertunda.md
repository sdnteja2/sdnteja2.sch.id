# Pekerjaan tertunda

Dicatat 29 November 2026, diperbarui di hari yang sama setelah mode Jelajah selesai.

## 1. Kunjungan 3D (`/kunjungan`)

Sudah selesai:

- Mode **Lihat** (kamera bebas + 5 preset) dan mode **Jelajah** (sudut pandang orang, tanpa karakter): berjalan dengan
  `W A S D`/panah atau joystick di HP, tertahan dinding dan perabot, naik teras/anak tangga, pintu membuka otomatis,
  nama ruangan muncul saat dekat pintu. Logika di `app/utils/kunjunganWalk.ts`.
- Pintu berengsel (`DOOR_*`, custom property `open_angle` dan `room`), paving herringbone abu-abu, perabot kelas,
  Ruang Guru (meja administrasi, operator, lemari, arsip), Ruang Kepala Sekolah.
- Pintu ruangan Bangunan 1 di ujung timur, Bangunan 2 di ujung selatan; dinding belakang hanya jendela kecil atas.
- Atap menempel ke dinding (tanpa celah), tiang teras/portiko tersambung ke atap, tembok putih sisi barat,
  sudut tenggara tersambung, plang "SD NEGERI TEJA II" di dalam pagar samping pohon.

Selesai tahap berikutnya: isi Perpustakaan dan UKS, Labkom sebagai kelas biasa (tanpa komputer), cahaya dalam ruangan,
mode ringan untuk HP, kompresi Draco (1,9 MB), peta mini, suara langkah, kartu info ruangan, dan titik info Lapangan.
Lalu tembok batas barat daya mengikuti garis halaman dengan jurang di luarnya, jalan aspal 3,5 m di sisi timur,
perabot toilet (kloset jongkok, ember, wastafel WC guru), dan tombol layar penuh.

Ide lanjutan (belum dikerjakan): titik info tambahan (gerbang, plang sekolah), musik latar, klik peta mini untuk berpindah tempat.

Catatan: naikkan `v` di `KUNJUNGAN_MODEL_URL` (`app/utils/kunjungan.ts`) setiap kali GLB dibuat ulang.

## 2. PDF buku dipindah ke Cloudflare R2 (sudah diterapkan)

162 dari 174 buku sekarang dibaca dari `pdf.sdnteja2.sch.id` (R2). 12 buku masih menunggu PDF pengganti karena
berkas Google Drive-nya sudah hilang. Daftar dan caranya ada di
[2026-11-29-rencana-migrasi-pdf-r2.md](./2026-11-29-rencana-migrasi-pdf-r2.md).

## 3. CI GitHub (sudah dibereskan)

Dulu workflow `.github/workflows/ci.yml` memakai pnpm, padahal proyek ini memakai bun, sehingga CI selalu gagal sejak
September 2026. Sekarang:

1. CI memakai `oven-sh/setup-bun` dengan versi dari `packageManager`, lalu `bun install --frozen-lockfile`.
2. Lint bersih: folder berawalan titik (konfigurasi alat pengembang) dikeluarkan dari lint, 5 error lama diperbaiki.
3. Typecheck bersih: 64 error di `server/api/search.get.ts` hilang setelah `queryCollection` diimpor dari
   `@nuxt/content/nitro` (tipe rute Nitro ikut memeriksa file server dengan konteks app), sisanya diperbaiki di
   halaman guru, buku, panduan, dan komponen pencarian.
