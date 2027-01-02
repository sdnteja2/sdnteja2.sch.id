export default defineEventHandler(async (event) => {
  await batasiFormulir(event)
  const hasil = skemaRekap.safeParse(await readBody(event))
  if (!hasil.success) throw createError({ statusCode: 422, statusMessage: hasil.error.issues[0]?.message ?? 'Isian belum lengkap' })
  const { kelas } = await panggilSpreadsheet<{ kelas: string }>(event, { aksi: 'rekap', data: hasil.data })
  return { kelas }
})
