import type { H3Event } from 'h3'

// Apps Script butuh 1 sampai 3 detik, jadi hasilnya disimpan sebentar supaya halaman info tetap cepat
const bacaPengaturan = defineCachedFunction(
  async (event: H3Event): Promise<PengaturanSpmb> => {
    const { tahun, buka, tutup } = await panggilSpreadsheet<PengaturanSpmb>(event, { aksi: 'status' })
    return { tahun, buka, tutup }
  },
  { name: 'spmb-pengaturan', getKey: () => 'semua', maxAge: 60, swr: false }
)

export default defineEventHandler(async (event): Promise<StatusSpmb> => {
  const db = d1Salinan(event)
  const salinan = db && await bacaSalinan<PengaturanSpmb>(db, 'spmb', 'pengaturan').catch(() => null)
  // Bila spreadsheet tidak terjangkau, formulir dianggap tertutup
  const pengaturan = salinan ?? await bacaPengaturan(event).catch(() => PENGATURAN_BAWAAN)
  return { ...pengaturan, terbuka: spmbTerbuka(pengaturan) }
})
