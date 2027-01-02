# Tanya Jadu, asisten situs

Dicatat 2 Januari 2027.

- Tombol **Tanya Jadu** di header membuka panel tanya jawab. Maskotnya SVG di `app/components/jadu/Maskot.vue`.
- Alur: panel → `/api/jadu` → Workers AI (binding `AI` di `wrangler.json`, model Gemma 4). Tidak ada kunci yang perlu diisi.
- Sumber jawaban hanya `jadu.json`, dibuat saat build dari halaman situs (hook `nitro:init` di `nuxt.config.ts`). Spreadsheet
  sekolah tidak pernah dibaca. Halaman per buku dan per video tidak ikut.
- **Di luar isi situs selalu ditolak.** Model wajib menulis nomor sumber; jawaban tanpa sumber diganti penolakan di
  `bacaJawaban` (`shared/utils/jadu.ts`).
- Batas: 6 pertanyaan per menit dan 100 per hari tiap alamat IP (satu WiFi dihitung satu), 200 per hari untuk seluruh situs. Percakapan dan alamat IP
  tidak disimpan.
- Isi situs berubah = jawaban ikut berubah setelah build berikutnya.
