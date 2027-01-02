// Dari D1; Apps Script (1 sampai 3 detik) hanya cadangan selama salinannya belum ada
export default defineEventHandler(async (event) => {
  const db = d1Salinan(event)
  const salinan = db && await bacaSalinan<Prestasi[]>(db, 'prestasi', 'semua').catch(() => null)
  return salinan ?? (await panggilSpreadsheet<{ prestasi: Prestasi[] }>(event, { aksi: 'prestasi' })).prestasi
})
