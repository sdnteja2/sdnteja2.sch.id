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

/** "ANAK A, ANAK B" dari spreadsheet menjadi ["Anak A", "Anak B"] */
export const daftarPeserta = (teks: string) => teks.split(',').map(n => n.trim()).filter(Boolean)
  .map(n => n.toLowerCase().replace(/(^|[\s.-])\p{L}/gu, h => h.toUpperCase()))
