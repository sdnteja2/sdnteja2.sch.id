export interface Prestasi {
  tahun: number
  lomba: string
  bidang: string
  tingkat: string
  peringkat: string
  jenis: string
  penyelenggara: string
  /** Kosong bila tidak ada foto */
  foto: string
  /** Kosong bila nama belum boleh ditampilkan */
  peserta: string
}
