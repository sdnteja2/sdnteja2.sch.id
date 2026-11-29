# Catatan Progres Model 3D Sekolah SDN Teja II (Blender & Nuxt + TresJS)

**Terakhir diperbarui:** 2026-11-29  
> Dipindahkan dari proyek terpisah `kunjungan-teja2` ke repo website (folder `kunjungan-3d/`).
> Path di bawah relatif terhadap root repo.

**Output Blender:** `kunjungan-3d/SDN_Teja_II.blend`  
**Output Web 3D (GLB):** `public/models/sdn_teja_ii.glb`  
**Generator Script:** `kunjungan-3d/build_sdn_teja2.py` (jalankan: `blender --background --python kunjungan-3d/build_sdn_teja2.py`)  
**Web App (Nuxt + TresJS):** halaman `app/pages/kunjungan.vue` & komponen `app/components/kunjungan/SchoolScene.vue` (rute `/kunjungan`)  
**Blender Version:** Blender 5.3.0 (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`)  
**Tujuan Render:** Google Colab Pro (Cycles + GPU OPTIX, `1920x1080`, `128` samples, Denoise aktif) & Web Interaktif (`bun run dev`)

---

## 1. Status yang Sudah Selesai

### Gaya Visual & Material (Gaya Bruno Simon + Sesuai Foto Asli SDN Teja II)
- **Palet Bruno Simon**: Tanah luar *terracotta-peach* hangat (`#f6c79c`), paving halaman *warm sandstone*, atap *coral-terracotta* cerah, dinding *warm cream*, tiang & aksen biru *teal-cyan*, pohon *mint-emerald*, dan pencahayaan *golden-hour*.
- **Lantai teras & ruangan**: Granit ukuran **60×60 cm** (`MAT_Floor_Granit60`, tekstur ter-*pack* di `.blend` & `.glb`).
- **Halaman sekeliling**: Paving block pola **anyam 45°** (`MAT_Paving_Anyam`, tekstur ter-*pack*), **kecuali** area Lapangan Upacara (beton polos bergaris putih + tiang bendera Merah Putih).
- **Papan nama ruangan**: Ukuran **60×20 cm** berwarna biru dengan teks putih 3D di atas pintu setiap ruangan.
- **Kaca & pintu**: Kaca *tinted* gelap reflektif (`transmission=0` agar tampil jelas di Three.js/GLB), kusen aluminium gelap, daun pintu berpanel kaca atas dengan gagang perak.
- **Atap**: Semua bangunan memakai **atap pelana murni** (2 bidang miring depan–belakang, dinding segitiga *ampig* putih tertutup penuh, lisplank coklat tua miring mengikuti atap).

### Detail Bangunan 1–5 & Pagar (Sesuai `Denah dan DED/denah.jpg`, DED PDF, & Foto Lapangan)
1. **Bangunan 1 (`COL_Bangunan_1_Utara`)** — Utara, menghadap Selatan:
   - `Kelas V` (7,25 m) | `Kelas VI` (7,25 m) | `R. Guru` (7,25 m) + selasar 2,08 m.
   - Jendela 3-daun terintegrasi *bovenlicht*, pintu seragam, **tempat duduk teras** keramik terakota di bawah jendela, dan **bak tanaman (*planter box*)** abu-abu gelap di depan teras.
2. **Bangunan 2 (`COL_Bangunan_2_Timur`)** — Timur, menghadap Barat (menempel ke batas jalan timur `X = +15,7`):
   - `R. Kepsek` (4,00 m) | `Kelas II` (7,25 m) | `Kelas III` (7,25 m) | `Kelas IV` (7,25 m) + selasar 2,03 m.
   - **Tempat duduk teras** warna krem di bawah jendela dan **bak tanaman (*planter box*)** abu-abu gelap di depan teras.
3. **Bangunan 3 (`COL_Bangunan_3_Toilet_Gudang`)** — Menempel di ujung selatan Bangunan 2, menghadap Barat:
   - **WC Siswa**: 2 pintu langsung di dinding luar + cat biru bagian bawah (1,15 m).
   - **WC Guru**: 1 bukaan pintu masuk utama yang lebar, dengan 2 pintu bilik WC di bagian dalam.
   - **Tangga teras**: anak tangga penuh selebar bangunan WC.
   - **Toren air**: Tangki oranye di atas menara rangka besi hitam di samping dinding selatan WC (bebas dari atap), tepat di depan tembok putih pendek sebelum gerbang mobil.
4. **Bangunan 4 (`COL_Bangunan_4_Labkom`)** — Barat Lapangan, menghadap Timur:
   - `Kelas I (Pagi) / Lab. Komputer` (8,00 m × 7,00 m + selasar 2,03 m), 3 *bay* simetris (4 tiang & pilaster biru), 2 jendela 3-daun terintegrasi *bovenlicht*, 1 pintu ganda tengah, anak tangga penuh, dinding samping polos putih, dan 3 jendela kecil tinggi (`BV-1`) di dinding belakang.
5. **Bangunan 5 (`COL_Bangunan_5_UKS_Perpus`)** — Tenggara (`X = 10,2, Y = -32,2`), berjarak ~7 m (1 ruangan) di selatan WC untuk akses masuk mobil:
   - `R. UKS` (3,00 m Utara) + `Perpustakaan` (8,00 m Selatan).
   - **Sisi Timur (jalan)**: 2 portiko atap pelana kecil menonjol (UKS & Perpus) bertiang biru & kanopi beton putih, di balik pagar tembok putih bercelah vertikal.
   - **Sisi Barat (halaman)**: teras dengan tiang berumpak biru, 2 pintu + jendela.
   - **Sisi Utara**: 1 jendela kecil tinggi 3-daun (`BV-1`).
   - **Sisi Selatan**: dinding putih polos tanpa kaca/jendela.
6. **Pagar & Gerbang**:
   - **Sisi Barat**: kosong tanpa pagar.
   - **Sisi Timur**: tidak ada pagar di belakang Bangunan 2 & 3 (dinding bangunan langsung batas jalan); terdapat **Gerbang Mobil** (besi geser hitam antara WC & UKS) dan **Gerbang Kecil Biru** (jeruji beton biru + pintu besi hitam antara Bangunan 1 & Bangunan 2) yang menerus menjadi pagar tiang biru + kisi-kisi besi bergaris mengelilingi sisi utara Bangunan 1.

### Web Viewer Interaktif (`bun run dev` → `http://localhost:3000/kunjungan`)
- Menyatu dengan website utama: Nuxt 4 + Nuxt UI + TresJS v5 + Three.js, halaman `/kunjungan`.
- OrbitControls luar, 5 preset kamera (`Tampak Udara`, `Tampak Atas`, `Lapangan Upacara`, `Bangunan 1 (Utara)`, `Gerbang Mobil & UKS`), dan panel info denah.

---

## 2. Yang Belum Selesai / Rencana Lanjutan

1. **Fitur Masuk ke Dalam Ruangan (`First-Person Walk` / `WASD`) di Web Three.js**:
   - Tambahkan mode jalan (`WASD` / tombol panah + geser mouse untuk menengok) serta preset kamera masuk ke dalam ruangan di `SchoolScene.vue` & `app.vue`.
   - Buka daun pintu ruangan (atau buat animasi pintu terbuka) + tambahkan pencahayaan interior agar bagian dalam ruangan terang dan bisa dijelajahi.
2. **Interior & Perabotan Ruangan**:
   - Tambahkan properti/furniture di dalam kelas (meja & kursi siswa, meja guru, papan tulis), Labkom (meja & komputer), Perpustakaan (rak buku & meja baca), UKS (tempat tidur/kasur & lemari P3K), dan WC (kloset/bak air).
3. **Detail Tambahan dari Foto Lapangan (Jika Ada)**:
   - Penyesuaian detail fasad atau properti halaman tambahan sesuai foto lanjutan.

---

## 3. Cara Regenerate & Menjalankan
- **Regenerate `.blend` & `.glb`**:
  ```powershell
  # dari root repo website
  & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python "kunjungan-3d\build_sdn_teja2.py"
  ```
  Script menyimpan `.blend` di `kunjungan-3d/`, mengekspor GLB ke `public/models/sdn_teja_ii.glb`,
  dan menulis gambar pratinjau `kunjungan-3d/preview_*.png` (tidak di-commit).
- **Jalankan Web 3D Interaktif**:
  ```powershell
  bun run dev   # lalu buka http://localhost:3000/kunjungan
  ```
