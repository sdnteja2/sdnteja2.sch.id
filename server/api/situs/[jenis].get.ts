/** Profil guru, alumni, dana BOS, video, riset, dan jumlah siswa per kelas dari D1. Selama belum ada, halaman memakai isi Nuxt Content. */
export default defineEventHandler(async (event) => {
  const jenis = getRouterParam(event, 'jenis')
  const db = d1Salinan(event)
  const isi = db && (jenis === 'guru' || jenis === 'alumni' || jenis === 'siswa' || jenis === 'bos' || jenis === 'video' || jenis === 'riset') && await bacaSalinan<object[]>(db, jenis, 'semua').catch(() => null)
  if (!isi) throw createError({ statusCode: 404, statusMessage: 'Belum ada salinan' })
  return isi
})
