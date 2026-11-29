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
export const KUNJUNGAN_MODEL_URL = '/models/sdn_teja_ii.glb?v=13'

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

export type KunjunganQuality = 'tinggi' | 'ringan'

/** Peta mini hasil render ortografis `render_minimap` di `kunjungan-3d/build_sdn_teja2.py`. */
export const KUNJUNGAN_MINIMAP = {
  url: '/models/minimap.jpg?v=4',
  /** Tengah area peta dalam koordinat Blender (X = timur, Y = utara); harus sama dengan MINIMAP_CENTER. */
  center: [-1.65, -6] as [number, number],
  /** Lebar x tinggi area peta dalam meter; harus sama dengan MINIMAP_SIZE. */
  size: [38, 76] as [number, number]
}

/** Ubah posisi Three.js (x = timur, z = selatan) menjadi posisi persen di gambar peta mini. */
export function kunjunganMinimapPercent(x: number, z: number) {
  const [cx, cy] = KUNJUNGAN_MINIMAP.center
  const [w, h] = KUNJUNGAN_MINIMAP.size
  return {
    left: Math.min(100, Math.max(0, ((x - cx) / w + 0.5) * 100)),
    top: Math.min(100, Math.max(0, (0.5 - (-z - cy) / h) * 100))
  }
}

export interface KunjunganInfo {
  title: string
  text: string
  icon: string
  link?: { label: string, to: string }
}

/**
 * Keterangan ruangan, kuncinya nama ruangan pada engsel pintu (`room`).
 * Keterangan kelas (jumlah siswa & wali kelas) dibuat dari konten Data Siswa di halaman.
 */
export const kunjunganRoomInfo: Record<string, Omit<KunjunganInfo, 'title'>> = {
  'Ruang Guru': {
    icon: 'i-lucide-briefcase',
    text: 'Ruang kerja dewan guru: meja administrasi tiap guru, meja operator, lemari, dan lemari arsip.',
    link: { label: 'Guru & Tendik', to: '/data/guru' }
  },
  'Ruang Kepala Sekolah': {
    icon: 'i-lucide-user-round',
    text: 'Ruang kerja kepala sekolah dan tempat menerima tamu.',
    link: { label: 'Profil Sekolah', to: '/data/sekolah' }
  },
  'Perpustakaan': {
    icon: 'i-lucide-library',
    text: 'Rak buku, meja baca, dan meja pustakawan. Buku pelajaran digital juga bisa dibaca langsung di website.',
    link: { label: 'Buka Pojok Baca', to: '/media/buku' }
  },
  'UKS': {
    icon: 'i-lucide-heart-pulse',
    text: 'Usaha Kesehatan Sekolah: tempat tidur, lemari obat, kotak P3K, dan timbangan untuk pertolongan pertama dan pemeriksaan kesehatan siswa.'
  },
  'Toilet Siswa': { icon: 'i-lucide-droplets', text: 'Toilet untuk siswa.' },
  'Toilet Guru': { icon: 'i-lucide-droplets', text: 'Toilet untuk guru dan tenaga kependidikan.' }
}

/** Titik info di luar ruangan, muncul saat pengunjung berada dalam radius (meter) dari posisinya. */
export const kunjunganInfoPoints: (KunjunganInfo & { position: [number, number], radius: number })[] = [
  {
    title: 'Lapangan Upacara',
    icon: 'i-lucide-flag',
    position: [-1, -6],
    radius: 5.5,
    text: 'Tempat upacara bendera, senam pagi, dan kegiatan olahraga siswa. Tiang bendera Merah Putih berdiri di sisi utara.'
  }
]

export const kunjunganBangunan = [
  { nama: 'Bangunan 1', isi: 'Kelas V, Kelas VI, Ruang Guru' },
  { nama: 'Bangunan 2', isi: 'Ruang Kepala Sekolah, Kelas II, III, IV' },
  { nama: 'Bangunan 3', isi: 'Gudang & WC' },
  { nama: 'Bangunan 4', isi: 'Kelas I / Lab. Komputer' },
  { nama: 'Bangunan 5', isi: 'UKS & Perpustakaan' }
]
