import { z } from 'zod'

const hariJakarta = (kini: Date) => new Date(kini.getTime() + 7 * 3600_000).toISOString().slice(0, 10)
/** Senin pekan ini dan pekan lalu (waktu Jakarta). Rekap yang lebih lama tidak diterima. */
export const pekanDiterima = (kini = new Date()) => {
  const t = new Date(`${hariJakarta(kini)}T00:00:00Z`)
  const senin = t.getTime() - ((t.getUTCDay() + 6) % 7) * 86_400_000
  return [senin, senin - 7 * 86_400_000].map(n => new Date(n).toISOString().slice(0, 10))
}

const hari = z.number().int().min(0).max(7)
/** Rekap mingguan 7 kebiasaan dari aplikasi Jadu. Tanpa nama: hanya kode kelas dan nomor absen. */
export const skemaRekap = z.object({
  kode: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/, 'Kode kelas terdiri dari 6 huruf atau angka'),
  absen: z.number().int().min(1, 'Nomor absen 1 sampai 50').max(50, 'Nomor absen 1 sampai 50'),
  pekan: z.string().refine(p => pekanDiterima().includes(p), 'Hanya pekan ini dan pekan lalu yang bisa dikirim. Periksa tanggal di HP'),
  kebiasaan: z.array(hari).length(7),
  terisi: hari,
  sah: hari,
  perangkat: z.string().regex(/^[a-z0-9]{6}$/),
  setuju: z.literal(true, { error: 'Perlu persetujuan orang tua' })
}).refine(d => d.sah <= d.terisi && d.kebiasaan.every(n => n <= d.sah), 'Angka rekap tidak cocok')
