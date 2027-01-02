import { z } from 'zod'

export const JALUR_SPMB = ['Domisili', 'Afirmasi', 'Mutasi'] as const
export const HUBUNGAN_WALI = ['Ayah', 'Ibu', 'Wali'] as const

/** Ikut disimpan di spreadsheet sebagai bukti persetujuan (PP 33/2026 Pasal 36 dan 38) */
export const PERSETUJUAN_SPMB = 'Saya orang tua/wali anak ini dan menyetujui data di atas dipakai sekolah untuk keperluan SPMB.'

export interface PengaturanSpmb {
  /** Tahun ajaran, mis. "2027/2028" */
  tahun: string
  /** YYYY-MM-DD, tanggal pertama formulir dibuka (WIB) */
  buka: string | null
  /** YYYY-MM-DD, tanggal terakhir formulir dibuka (WIB) */
  tutup: string | null
}

export interface StatusSpmb extends PengaturanSpmb {
  terbuka: boolean
}

export const PENGATURAN_BAWAAN: PengaturanSpmb = { tahun: '2027/2028', buka: null, tutup: null }

const teks = (label: string, min: number, max: number) =>
  z.string({ error: `${label} wajib diisi` })
    .transform(v => v.replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(min, `${label} wajib diisi`).max(max, `${label} terlalu panjang`))

/** Tanggal YYYY-MM-DD yang benar-benar ada di kalender */
export const isTanggal = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v)
  && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))
  && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v)

/** "+62 812-3456-7890" menjadi "081234567890" */
export const rapikanWa = (v: string) => v.replace(/\D/g, '').replace(/^62/, '0')

export const skemaPendaftaran = z.object({
  nama: teks('Nama anak', 2, 100),
  jenisKelamin: z.enum(['L', 'P'], { error: 'Pilih jenis kelamin' }),
  tanggalLahir: z.string({ error: 'Tanggal lahir wajib diisi' }).refine(isTanggal, 'Tanggal lahir tidak valid'),
  jalur: z.enum(JALUR_SPMB, { error: 'Pilih jalur pendaftaran' }),
  asalTk: z.string().trim().max(100, 'Nama TK terlalu panjang').optional().default(''),
  namaWali: teks('Nama orang tua/wali', 2, 100),
  hubungan: z.enum(HUBUNGAN_WALI, { error: 'Pilih hubungan dengan anak' }),
  wa: z.string({ error: 'Nomor WhatsApp wajib diisi' })
    .transform(rapikanWa)
    .pipe(z.string().regex(/^08\d{8,11}$/, 'Nomor WhatsApp diawali 08, 10 sampai 13 angka')),
  alamat: teks('Alamat', 5, 200),
  setuju: z.literal(true, { error: 'Centang persetujuan terlebih dahulu' })
})

export const tanggalWib = (saat = new Date()) =>
  new Date(saat.getTime() + 7 * 3600_000).toISOString().slice(0, 10)

export const spmbTerbuka = (p: PengaturanSpmb, saat = new Date()) => {
  const hari = tanggalWib(saat)
  return Boolean(p.buka && p.tutup && hari >= p.buka && hari <= p.tutup)
}

/** Umur (tahun, bulan) pada 1 Juli tahun ajaran, dasar seleksi kelas 1 SD */
export const umurPada1Juli = (tanggalLahir: string, tahunAjaran: string) => {
  const [t = 0, b = 0, h = 0] = tanggalLahir.split('-').map(Number)
  const bulan = (Number(tahunAjaran.slice(0, 4)) - t) * 12 + (7 - b) - (h > 1 ? 1 : 0)
  return { tahun: Math.floor(bulan / 12), bulan: ((bulan % 12) + 12) % 12, totalBulan: bulan }
}

export const formatTanggal = (v: string) =>
  new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${v}T00:00:00Z`))
