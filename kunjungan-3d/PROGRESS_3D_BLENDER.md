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
- **Halaman sekeliling**: Paving block abu-abu pola **herringbone 45°** (bata 20×10 cm, `MAT_Paving_Herringbone`, tekstur ter-*pack*), **kecuali** area Lapangan Upacara (beton polos bergaris putih + tiang bendera Merah Putih).
- **Papan nama ruangan**: Ukuran **60×20 cm** berwarna biru dengan teks putih 3D di atas pintu setiap ruangan.
- **Kaca & pintu**: Kaca *tinted* gelap reflektif (`transmission=0` agar tampil jelas di Three.js/GLB), kusen aluminium gelap, daun pintu berpanel kaca atas dengan gagang perak.
- **Atap**: Semua bangunan memakai **atap pelana murni** (2 bidang miring depan–belakang, dinding segitiga *ampig* putih tertutup penuh, lisplank coklat tua miring mengikuti atap).
- **Atap menempel ke dinding**: bidang atap melewati puncak dinding tepat di garis dinding, lalu turun ke ujung overhang (sebelumnya seluruh atap melayang ±40 cm). Segitiga *ampig* kini sampai ke sisi bawah bubungan. Tiang teras disambung balok ke atap, termasuk teras barat UKS/Perpus dan portiko timur (atap portiko bertumpu di pelat kanopi).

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
   - **Sisi Barat**: tembok putih polos setinggi 1,8 m dari tembok selatan sampai pagar utara.
   - **Sudut tenggara**: tembok bercelah sepanjang UKS/Perpus kini tersambung rapat ke tembok selatan.
   - **Sisi barat daya (jurang)**: tembok putih mengikuti garis batas `JURANG_LINE` dari tembok selatan (X = 0) ke tembok barat (Y = -4,2). Halaman paving dipotong mengikuti garis itu; di luar garis tanah menurun hingga 12 m (`jurang_depth`), lerengnya berwarna tanah dan ada pohon di lereng/dasar jurang. Penghalang mode jalan dicatat per potongan 0,5 m.
   - **Jalan timur**: jalan aspal selebar 3,5 m (muat 1 mobil + 1 motor), tepinya 0,5 m dari dinding bangunan.
   - **Plang sekolah**: di dalam pagar timur, di samping pohon dekat gerbang kecil; papan setinggi 1,9 m terbaca dari jalan.
   - **Sisi Timur**: tidak ada pagar di belakang Bangunan 2 & 3 (dinding bangunan langsung batas jalan); terdapat **Gerbang Mobil** (besi geser hitam antara WC & UKS) dan **Gerbang Kecil Biru** (jeruji beton biru + pintu besi hitam antara Bangunan 1 & Bangunan 2) yang menerus menjadi pagar tiang biru + kisi-kisi besi bergaris mengelilingi sisi utara Bangunan 1.

### Pintu Berengsel & Perabot Ruangan
- **Pintu bisa dibuka**: setiap daun pintu digantung pada Empty engsel `DOOR_<prefix>_<L|R>` dengan custom property `door`, `open_angle` (radian, selalu membuka ke dalam ruangan), dan `room` (nama ruangan). Ikut terekspor sebagai `userData` di Three.js (`export_extras=True`). Di web cukup putar engsel pada sumbu Y sebesar `open_angle`.
- **Posisi pintu**: pintu ruangan di Bangunan 1 berada di ujung timur, di Bangunan 2 di ujung selatan (Kepsek sudah di sisi selatan). Jendela depan, bangku teras, bak tanaman, dan perabot ikut dicerminkan (`MirroredBatch`).
- **Dinding belakang** Bangunan 1 & 2: hanya jendela kecil tinggi (`BV-1`) seperti Labkom, sesuai foto lapangan.
- **Isi kelas** (Kelas I–VI): meja ganda 120×50 cm + bangku sesuai jumlah siswa per rombel, papan tulis di dinding sisi pintu, meja & kursi guru, 2 lemari dua pintu di dinding seberang.
- **Ruang Guru**: 7 meja administrasi guru (map, kertas, wadah pulpen) + 1 meja operator (komputer & printer), 4 lemari kayu, 2 lemari arsip besi, papan informasi, dan dispenser air.
- **Ruang Kepala Sekolah**: meja kerja, 2 kursi tamu, lemari.
- **Perpustakaan**: 7 rak buku berisi buku warna-warni, 4 meja baca dengan 16 kursi, meja pustakawan dengan komputer.
- **UKS**: 2 tempat tidur, lemari obat berpintu kaca, meja dengan kotak P3K, timbangan badan.
- **Kelas I / Labkom**: diisi sebagai kelas biasa (tanpa komputer).
- **Toilet**: Toilet Siswa 2 bilik bersekat, Toilet Guru 2 bilik di balik dinding dalam (posisinya diperbaiki; dulu terpasang di tengah gedung). Tiap bilik berisi kloset jongkok dan ember dengan gayung; wastafel dengan cermin di ruang depan Toilet Guru.
- **Zona ruangan** (`ROOM_*`, Empty kubus dengan custom property `room`): web memakai zona ini untuk menentukan ruangan tempat pengunjung berada.
- **Kompresi**: GLB diekspor dengan Draco (3,8 MB → 1,9 MB); dekoder disalin ke `public/draco/`.
- **Peta mini**: `render_minimap` menyimpan tampak atas ortografis ke `public/models/minimap.jpg` (area 38 × 76 m, harus sama dengan `KUNJUNGAN_MINIMAP` di `app/utils/kunjungan.ts`).
- **Opsi build**: `KUNJUNGAN_SKIP_PREVIEW=1` (lewati pratinjau & peta mini), `KUNJUNGAN_DRACO=0` (tanpa Draco), `KUNJUNGAN_GLB_OUT=path`.
- Perabot digabung menjadi satu mesh per material per gedung (`BoxBatch`) agar ringan di web.
- Pratinjau: `preview_paving.png`, `preview_pintu_terbuka.png`, `preview_kelas_dalam.png`, `preview_kelas_atas.png`, `preview_kelas_atas_b2.png`, `preview_ruang_guru_dalam.png`, `preview_ruang_guru_atas.png`, `preview_depan_b1.png`, `preview_depan_b2.png`, `preview_belakang_b1.png`, `preview_belakang_b2.png` (pintu dibuka & atap disembunyikan hanya saat render pratinjau).

### Web Viewer Interaktif (`bun run dev` → `http://localhost:3000/kunjungan`)
- Menyatu dengan website utama: Nuxt 4 + Nuxt UI + TresJS v5 + Three.js, halaman `/kunjungan`.
- **Mode Lihat**: OrbitControls luar, 5 preset kamera (`Tampak Udara`, `Tampak Atas`, `Lapangan Upacara`, `Bangunan 1 (Utara)`, `Gerbang Mobil & UKS`), dan panel info denah.
- **Mode Jelajah** (sudut pandang orang, tanpa karakter): `app/utils/kunjunganWalk.ts`.
  - Kontrol: `W A S D` / panah untuk berjalan, `Q`/`E` atau panah kiri/kanan untuk berbelok, seret untuk menoleh, `Shift` untuk berlari; di HP joystick (`KunjunganJoystick`) + geser layar.
  - Penghalang dari AABB tiap mesh (dinding, kaca, tiang, pagar) + `userData.colliders` perabot dari Blender; lantai/anak tangga ≤ 0,43 m bisa dinaiki; mata 1,55 m di atas lantai.
  - Pintu (`DOOR_*`) membuka otomatis bila jarak < 2,4 m dan menutup bila > 3,2 m; nama ruangan pintu terdekat tampil di atas layar.
  - Titik awal: Lapangan, Kelas V, Ruang Guru, Kelas II, Kelas I / Labkom, UKS, Perpustakaan (`kunjunganWalkPoints` di `app/utils/kunjungan.ts`).
  - Cahaya tambahan otomatis saat berada di bawah atap/plafon (ruangan tidak lagi gelap).
  - Peta mini dengan panah posisi & arah pandang, kartu info ruangan (jumlah siswa & wali kelas diambil dari konten Data Siswa), titik info Lapangan Upacara.
  - Suara langkah kaki (Web Audio, tanpa file), bunyi berbeda di lantai granit dan paving; bisa dimatikan.
- **Layar penuh**: tombol di kanan atas (Fullscreen API; di iPhone penampil dibuat menutupi layar dengan CSS).
- **Kualitas**: tombol Kualitas Tinggi / Mode Ringan (tanpa bayangan, resolusi 1x). Otomatis ringan bila CPU ≤ 4 inti atau RAM ≤ 4 GB; pilihan disimpan di browser.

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
