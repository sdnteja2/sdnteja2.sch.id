export interface KunjunganCameraPreset {
  id: string
  label: string
  subtitle: string
  icon: string
  position: [number, number, number]
  target: [number, number, number]
}

/**
 * Model 3D sekolah hasil `kunjungan-3d/build_sdn_teja2.py`.
 * Naikkan angka `v` setiap kali GLB diekspor ulang agar cache browser ikut diperbarui.
 */
export const KUNJUNGAN_MODEL_URL = '/models/sdn_teja_ii.glb?v=7'

export const kunjunganPresets: KunjunganCameraPreset[] = [
  {
    id: 'aerial',
    label: 'Tampak Udara',
    subtitle: 'Keseluruhan kompleks SDN Teja II',
    icon: 'i-lucide-plane',
    position: [-28, 28, 48],
    target: [0, 2, 5]
  },
  {
    id: 'top',
    label: 'Tampak Atas',
    subtitle: 'Sesuai tata letak denah (utara ke atas)',
    icon: 'i-lucide-map',
    position: [0, 88, 6.1],
    target: [0, 0, 6]
  },
  {
    id: 'lapangan',
    label: 'Lapangan Upacara',
    subtitle: 'Tengah kompleks dan tiang bendera',
    icon: 'i-lucide-flag',
    position: [-5.5, 2.2, 10],
    target: [1, 2.5, -12]
  },
  {
    id: 'bangunan1',
    label: 'Bangunan 1 (Utara)',
    subtitle: 'Kelas V, Kelas VI, dan Ruang Guru',
    icon: 'i-lucide-school',
    position: [-1, 3.2, 3],
    target: [-1, 2.5, -20]
  },
  {
    id: 'gerbang',
    label: 'Gerbang & UKS',
    subtitle: 'Akses masuk mobil antara WC dan UKS',
    icon: 'i-lucide-door-open',
    position: [32, 6, 23.5],
    target: [10, 2, 23.5]
  }
]

export type KunjunganMode = 'lihat' | 'jelajah'

export interface KunjunganWalkPoint {
  id: string
  label: string
  icon: string
  /** Posisi kaki di bidang tanah Three.js: [x (timur), z (selatan)]. Tinggi lantai dihitung otomatis. */
  position: [number, number]
  /** Arah pandang: 0 = utara, π/2 = barat, -π/2 = timur, π = selatan. */
  yaw: number
}

/** Titik awal mode Jelajah (di selasar depan pintu, menghadap pintu). */
export const kunjunganWalkPoints: KunjunganWalkPoint[] = [
  { id: 'lapangan', label: 'Lapangan', icon: 'i-lucide-flag', position: [-1, 1.5], yaw: 0 },
  { id: 'kelas5', label: 'Kelas V', icon: 'i-lucide-school', position: [-5.8, -16.4], yaw: 0 },
  { id: 'guru', label: 'Ruang Guru', icon: 'i-lucide-briefcase', position: [8.7, -16.4], yaw: 0 },
  { id: 'kelas2', label: 'Kelas II', icon: 'i-lucide-school', position: [7, -4.3], yaw: -Math.PI / 2 },
  { id: 'kelas1', label: 'Kelas I / Labkom', icon: 'i-lucide-monitor', position: [-7.2, -9.5], yaw: Math.PI / 2 },
  { id: 'uks', label: 'UKS', icon: 'i-lucide-heart-pulse', position: [5.2, 28.4], yaw: -Math.PI / 2 },
  { id: 'perpus', label: 'Perpustakaan', icon: 'i-lucide-library', position: [5.2, 30.8], yaw: -Math.PI / 2 }
]

export const kunjunganBangunan = [
  { nama: 'Bangunan 1', isi: 'Kelas V, Kelas VI, Ruang Guru' },
  { nama: 'Bangunan 2', isi: 'Ruang Kepala Sekolah, Kelas II, III, IV' },
  { nama: 'Bangunan 3', isi: 'Gudang & WC' },
  { nama: 'Bangunan 4', isi: 'Kelas I / Lab. Komputer' },
  { nama: 'Bangunan 5', isi: 'UKS & Perpustakaan' }
]
