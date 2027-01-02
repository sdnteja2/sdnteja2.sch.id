// Apps Script butuh 1 sampai 3 detik, jadi hasilnya disimpan 10 menit
export default defineCachedEventHandler(async (event) => {
  const { prestasi } = await panggilSpreadsheet<{ prestasi: Prestasi[] }>(event, { aksi: 'prestasi' })
  return prestasi
}, { name: 'prestasi', getKey: () => 'semua', maxAge: 600 })
