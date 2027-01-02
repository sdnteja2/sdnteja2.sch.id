export default defineEventHandler(async (event) => {
  await batasiFormulir(event)
  const hasil = skemaAduan.safeParse(await readBody(event))
  if (!hasil.success) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Isian belum lengkap',
      data: hasil.error.issues.map(i => ({ name: i.path.join('.'), message: i.message }))
    })
  }
  const { nomor } = await panggilSpreadsheet<{ nomor: string }>(event, { aksi: 'aduan', data: hasil.data })
  return { nomor }
})
