/** Profil guru dari D1. Selama belum ada, halaman memakai isi Nuxt Content. */
export default defineEventHandler(async (event) => {
  const db = d1Salinan(event)
  const guru = db && await bacaSalinan<object[]>(db, 'guru', 'semua').catch(() => null)
  if (!guru) throw createError({ statusCode: 404, statusMessage: 'Belum ada salinan' })
  return guru
})
