# Rencana: pindahkan PDF buku dari Google Drive ke Cloudflare R2

Status: **belum diterapkan**. Kode pendukung sudah ada, tinggal menyiapkan bucket R2 dan menjalankan script.

## Masalah

Pembaca buku (`/media/buku/[slug]`) terasa berat karena PDF diambil dari Google Drive.

- Satu buku ±10 MB. Google Drive butuh ±2 detik per permintaan sebelum data mulai dikirim.
- Proxy bawaan `nuxt-pdf-kit` mengirim berkas utuh tanpa `Content-Length` dan tanpa dukungan Range,
  jadi pdf.js harus menunggu seluruh buku terunduh. Proxy ini sudah diganti dengan
  `server/routes/pdf-proxy/gdrive/[file].get.ts` yang mendukung Range, tetapi latensi Google Drive tetap ada.

## Cara SIBI (buku.kemendikdasmen.go.id)

PDF disimpan di server file statis (nginx) yang:

- mendukung HTTP Range (balasan `206 Partial Content`),
- mengizinkan akses lintas domain (`Access-Control-Allow-Origin: *`),
- memberi cache 1 tahun (`Cache-Control: public, max-age=31536000, immutable`),
- merespons ±0,3 detik.

pdf.js cukup mengambil potongan kecil, sehingga halaman pertama cepat tampil.

## Hasil pengukuran (pdf.js, koneksi rumah)

| Sumber PDF | Halaman 1 siap | Data diunduh |
|---|---|---|
| Google Drive lewat proxy lama | >16 detik | seluruh berkas |
| Google Drive lewat proxy baru (Range) | ±11 detik | ±9 MB |
| Server statis ala SIBI | ±1,4 detik | ±0,33 MB |

## Yang sudah disiapkan di kode

- `content.config.ts`: koleksi `buku` punya field opsional `pdfUrl`.
- `app/pages/media/buku/[slug].vue`: urutan sumber PDF adalah `pdfUrl` → Google Drive (`driveId`) → `link`.
  Buku tanpa `pdfUrl` tetap berjalan lewat Google Drive, jadi migrasi bisa bertahap.
- `scripts/migrasi-pdf-r2.mjs`: unduh PDF dari Drive, unggah ke R2, cek URL publik (harus 206), lalu
  tambahkan `pdfUrl` ke berkas `.yml`. Aman dijalankan ulang; buku yang sudah punya `pdfUrl` dilewati.
- `scripts/r2-cors.json`: aturan CORS untuk bucket (GET/HEAD, header `Range`, origin situs + localhost).

## Langkah penerapan

1. Di dashboard Cloudflare: buat bucket R2, mis. `sdnteja2-buku`.
2. Hubungkan bucket ke subdomain lewat **Settings → Custom Domains**, mis. `pdf.sdnteja2.sch.id`.
   (Jangan pakai URL `r2.dev` untuk produksi: dibatasi dan tanpa cache CDN.)
3. Login wrangler (membuka browser):

   ```bash
   npx wrangler login
   ```

4. Pasang aturan CORS:

   ```bash
   npx wrangler r2 bucket cors set sdnteja2-buku --file scripts/r2-cors.json
   ```

5. Uji coba 3 buku dulu, lalu buka halamannya di website:

   ```bash
   node scripts/migrasi-pdf-r2.mjs --bucket sdnteja2-buku --base https://pdf.sdnteja2.sch.id --limit 3
   ```

6. Jika lancar, jalankan untuk semua buku (tanpa `--limit`), lalu commit perubahan `content/buku/*.yml`.

Lihat rencana tanpa mengubah apa pun:

```bash
node scripts/migrasi-pdf-r2.mjs --dry-run --base https://pdf.sdnteja2.sch.id
```

## Catatan

- Kuota gratis R2: 10 GB penyimpanan, tanpa biaya bandwidth keluar.
- Setelah semua buku punya `pdfUrl`, proxy Google Drive tetap dibiarkan sebagai cadangan.
- Bug terpisah di `nuxt-pdf-kit`: penghitung halaman bisa menunjukkan angka salah (mis. "11 / 264"
  padahal halaman 1) karena perhitungan virtual scroll. Perlu diperbaiki di repo modulnya.
