import { z } from 'zod'

/** Nilai rapor satu murid: angka per mata pelajaran, dari ekspor NILAPOR di spreadsheet sekolah. */
export interface NilaiMurid {
  nama: string
  /** `peringkat` dan `siswa` (jumlah murid sekelas) kosong bila nilainya belum bisa diurutkan */
  rapor: { semester: string, kelas: string, peringkat: string, siswa: string, mapel: { nama: string, nilai: string }[] }[]
}

export const BATAS_SALAH = 5

export const skemaNilai = z.object({
  nisn: z.string({ error: 'Isi NISN' }).trim().regex(/^\d{10}$/, 'NISN terdiri dari 10 angka'),
  lahir: z.iso.date('Isi tanggal lahir')
})
