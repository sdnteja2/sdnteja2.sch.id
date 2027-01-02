import { z } from 'zod'

const skema = z.object({
  kunci: z.string(),
  baris: z.array(z.object({
    jenis: z.enum(['surat', 'prestasi', 'spmb', 'guru', 'alumni', 'siswa', 'nilai', 'bos', 'video', 'riset']),
    kunci: z.string().min(1).max(64),
    isi: z.union([z.record(z.string(), z.unknown()), z.array(z.unknown())])
  })).max(5000)
})

/** Dipanggil Apps Script setiap spreadsheet berubah (fungsi sinkron di scripts/layanan-apps-script.gs). */
export default defineEventHandler(async (event) => {
  const isi = skema.safeParse(await readBody(event))
  const { kunci } = useRuntimeConfig(event).spmb
  if (!kunci || !isi.success || isi.data.kunci !== kunci) throw createError({ statusCode: 403, statusMessage: 'Ditolak' })
  const db = d1Salinan(event)
  if (!db) throw createError({ statusCode: 503, statusMessage: 'D1 belum terhubung' })
  await gantiSalinan(db, isi.data.baris)
  return { ok: true, jumlah: isi.data.baris.length }
})
