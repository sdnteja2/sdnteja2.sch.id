export default defineEventHandler(async (event) => {
  await batasiFormulir(event)
  const hasil = skemaPendaftaran.safeParse(await readBody(event))
  if (!hasil.success) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Data belum lengkap',
      data: hasil.error.issues.map(i => ({ name: i.path.join('.'), message: i.message }))
    })
  }

  // Jadwal buka/tutup dan data ganda diperiksa di Apps Script, tempat datanya berada
  const { setuju: _, ...data } = hasil.data
  const { nomor, tahun } = await panggilSpreadsheet<{ nomor: string, tahun: string }>(event, {
    aksi: 'daftar',
    data: { ...data, persetujuan: PERSETUJUAN_SPMB }
  })
  return { nomor, tahun, nama: data.nama }
})
