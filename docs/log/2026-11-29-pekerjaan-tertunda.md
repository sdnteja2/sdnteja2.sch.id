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
  sudut tenggara tersambung, plang "SD NEGERI TEJA II" di luar pagar timur.

Belum dikerjakan:

| Pekerjaan | Isi |
|---|---|
| Isi Perpustakaan & UKS | Rak buku, meja baca, kursi (Perpustakaan); tempat tidur, lemari obat, meja (UKS). |
| Isi Labkom | Meja komputer bila Kelas I sekaligus dipakai sebagai lab. Saat ini diisi meja kelas biasa. |
| Pencahayaan dalam ruangan | Ruangan agak gelap karena tertutup atap; tambah cahaya saat pengunjung berada di dalam. |
| Kualitas di HP murah | Mode kualitas rendah: tanpa bayangan dan resolusi lebih kecil. |
| Kompres GLB | Model 3,7 MB. Bisa dikecilkan dengan meshopt/Draco dan tekstur WebP. |
| Tambahan (opsional) | Peta mini, suara langkah, titik info di lokasi tertentu. |

Catatan: naikkan `v` di `KUNJUNGAN_MODEL_URL` (`app/utils/kunjungan.ts`) setiap kali GLB dibuat ulang.

## 2. PDF buku dipindah ke Cloudflare R2

Rinciannya ada di [2026-11-29-rencana-migrasi-pdf-r2.md](./2026-11-29-rencana-migrasi-pdf-r2.md). Kodenya sudah siap.
Yang perlu dilakukan tinggal membuat bucket R2, menyambungkan domain `pdf.sdnteja2.sch.id`, lalu menjalankan
`scripts/migrasi-pdf-r2.mjs`.

## 3. CI GitHub selalu gagal

Workflow `.github/workflows/ci.yml` masih memakai pnpm, padahal proyek ini memakai bun (`packageManager: bun@1.3.14`).
Akibatnya CI gagal di langkah pertama, dan ini sudah terjadi sejak September 2026.
Deploy tidak terpengaruh, karena Cloudflare Workers Builds dan Vercel tetap berhasil.

Rencana perbaikan:

1. Ganti `pnpm/action-setup` dan `cache: pnpm` dengan `oven-sh/setup-bun`, lalu jalankan `bun install --frozen-lockfile`.
2. Bereskan 5 error lint lama (`app/pages/data/guru.vue`, `scripts/generate-search-index.mjs`, semuanya bisa
   `--fix`), dan keluarkan folder konfigurasi alat pengembang (berawalan titik) dari lint; 82 error lain berasal dari sana, lalu jalankan
   `bun run lint` di CI.
3. Langkah `bun run typecheck` ditambahkan setelah 71 error typecheck lama dibereskan.
