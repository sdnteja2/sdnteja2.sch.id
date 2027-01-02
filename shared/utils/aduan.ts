import { z } from 'zod'
import { rapikanWa } from './spmb'

export const JENIS_ADUAN = ['Aduan', 'Saran'] as const
export const PENGIRIM_ADUAN = ['Murid', 'Orang tua/wali', 'Guru/staf', 'Warga'] as const

export const skemaAduan = z.object({
  jenis: z.enum(JENIS_ADUAN, { error: 'Pilih aduan atau saran' }),
  pengirim: z.enum(PENGIRIM_ADUAN, { error: 'Pilih siapa Anda' }),
  isi: z.string({ error: 'Cerita wajib diisi' }).trim()
    .min(10, 'Ceritakan sedikit lebih lengkap').max(2000, 'Cerita terlalu panjang, paling banyak 2.000 huruf'),
  nama: z.string().trim().max(100, 'Nama terlalu panjang').optional().default(''),
  wa: z.string().transform(rapikanWa)
    .pipe(z.string().regex(/^(08\d{8,11})?$/, 'Nomor WhatsApp diawali 08, 10 sampai 13 angka'))
    .optional().default('')
})
