// Apps Script butuh 1 sampai 3 detik, jadi hasilnya disimpan 10 menit.
// Tanpa swr supaya perubahan di spreadsheet tidak tertunda satu kunjungan; jedanya tertutup simpanan di peramban.
export default defineCachedEventHandler(async (event) => {
  const { prestasi } = await panggilSpreadsheet<{ prestasi: Prestasi[] }>(event, { aksi: 'prestasi' })
  return prestasi
}, { name: 'prestasi', getKey: () => 'semua', maxAge: 600, swr: false })
