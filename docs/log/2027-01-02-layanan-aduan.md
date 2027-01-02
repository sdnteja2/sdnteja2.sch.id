# Halaman Layanan dan kanal aduan

Dicatat 2 Januari 2027.

- `/layanan`: satu pintu ke semua layanan sekolah. Daftarnya di `app/pages/layanan/index.vue`.
- `/layanan/aduan`: aduan dan saran, boleh tanpa nama. Dasarnya Permendikdasmen 6/2026 Pasal 12 (kanal pengaduan).
- Alur: formulir → `/api/layanan/aduan` → Apps Script (`scripts/layanan-apps-script.gs`) → spreadsheet. Admin mendapat
  email tanpa isi aduan, membaca spreadsheet, lalu meneruskan ke Kepala Sekolah dan mengubah kolom `Status`.
- SPMB: teks persetujuan orang tua kini disimpan di kolom `Persetujuan` (PP 33/2026 Pasal 36 dan 38).

- `/publikasi/prestasi`: dibaca dari lembar `PRESTASI` (disimpan sementara 10 menit). Hanya baris bercentang `Tampil di
  Situs`; nama murid hanya keluar bila `Nama Boleh Tampil` juga dicentang.
- Jumlah murid diperbarui ke 110 (Dapodik 31 Desember 2026). Angka 109 di halaman BOS adalah acuan dana, jangan disamakan.

## Pemasangan (sekali saja, sebelum halaman ditayangkan)

SPMB dan aduan memakai satu spreadsheet sekolah. Skripnya menambah tiga lembar: `Pendaftar`, `Pengaturan SPMB`, dan
`Aduan`. Lembar lain tidak disentuh.

1. **Tutup akses publik.** Di spreadsheet: **Bagikan → Akses umum → Dibatasi**. Bagikan hanya ke Kepala Sekolah. Semua
   orang yang diberi akses bisa membaca semua lembar, termasuk aduan.
2. Buka script.google.com → **Project baru**, tempel seluruh `scripts/layanan-apps-script.gs`. Jangan ditempel di skrip
   verifikasi surat yang sudah ada.
3. Ganti `GANTI_DENGAN_ID_SPREADSHEET` dengan ID dari alamat spreadsheet (bagian di antara `/d/` dan `/edit`), simpan.
4. Jalankan `pasang`, izinkan aksesnya. Kunci muncul di log eksekusi.
5. **Deploy → Deployment baru → Aplikasi web**. Jalankan sebagai: **Saya**. Akses: **Siapa saja**. Salin URL `/exec`.
6. Cloudflare, Worker `sdnteja2-sch-id` → **Settings → Variables and Secrets**: isi `NUXT_SPMB_URL` dan
   `NUXT_SPMB_KUNCI` dengan nilai baru. Spreadsheet SPMB lama tidak dipakai lagi; pindahkan isinya dulu bila ada.
