const SQL = {
  tabel: 'CREATE TABLE IF NOT EXISTS percobaan (kunci TEXT PRIMARY KEY, hari TEXT NOT NULL, jumlah INTEGER NOT NULL)',
  // Dihitung sebelum dicocokkan supaya permintaan yang datang bersamaan tidak lolos dari batas
  tambah: `INSERT INTO percobaan VALUES (?1, ?2, 1) ON CONFLICT (kunci) DO UPDATE
    SET jumlah = CASE WHEN hari = ?2 THEN jumlah + 1 ELSE 1 END, hari = ?2 RETURNING jumlah`,
  hapus: 'DELETE FROM percobaan WHERE kunci = ?1 RETURNING kunci'
}

/** Nilai rapor satu murid. NISN yang tidak ada dan tanggal lahir yang salah sengaja dijawab sama. */
export default defineEventHandler(async (event): Promise<NilaiMurid> => {
  await batasiFormulir(event)
  const isian = skemaNilai.safeParse(await readBody(event))
  if (!isian.success) throw createError({ statusCode: 422, statusMessage: isian.error.issues[0]?.message ?? 'Isian belum lengkap' })
  const belumBisa = () => createError({ statusCode: 503, statusMessage: 'Nilai belum bisa dibuka. Coba lagi sebentar lagi' })
  const db = d1Salinan(event)
  if (!db) throw belumBisa()

  const { nisn, lahir } = isian.data
  const murid = await bacaSalinan<NilaiMurid & { lahir: string }>(db, 'nilai', nisn).catch(() => {
    throw belumBisa()
  })
  if (murid) {
    const hari = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)
    await db.batch([db.prepare(SQL.tabel)])
    const hitung = await db.prepare(SQL.tambah).bind(nisn, hari).first<{ jumlah: number }>()
    if ((hitung?.jumlah ?? Infinity) > BATAS_SALAH) {
      throw createError({ statusCode: 429, statusMessage: 'Terlalu banyak percobaan untuk NISN ini. Coba lagi besok atau tanyakan kepada guru kelas' })
    }
    if (murid.lahir === lahir) {
      await db.prepare(SQL.hapus).bind(nisn).first()
      return { nama: murid.nama, rapor: murid.rapor }
    }
  }
  throw createError({ statusCode: 404, statusMessage: 'NISN atau tanggal lahir tidak cocok' })
})
