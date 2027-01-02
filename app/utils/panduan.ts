/** Daftar panduan. Bab dan waktu bacanya dihitung dari content/panduan/<id>/. */
export const PANDUAN = [
  {
    id: 'orang-tua',
    title: 'Panduan Orang Tua dan Warga',
    subtitle: 'Untuk keluarga dan warga Desa Teja',
    description: 'Cara memakai layanan situs sekolah, menemani anak belajar di rumah, dan membiasakan tujuh kebiasaan baik sehari-hari.',
    fase: 'Semua kelas',
    publisher: 'SDN Teja II',
    year: '2027',
    icon: 'i-lucide-house',
    pembaca: 'Orang tua dan warga',
    team: []
  },
  {
    id: 'ipas',
    title: 'Panduan Mata Pelajaran IPAS',
    subtitle: 'Ilmu Pengetahuan Alam dan Sosial',
    description: 'Membantu guru menerjemahkan Capaian Pembelajaran IPAS ke pembelajaran mendalam di kelas: materi esensial, alur tujuan pembelajaran, dan contoh modul ajar.',
    fase: 'Fase B & C (Kelas 3 - 6 SD)',
    publisher: 'BSKAP Kemendikdasmen',
    year: '2025 (Edisi Revisi)',
    icon: 'i-lucide-atom',
    pembaca: 'Guru kelas 3 sampai 6',
    team: [
      { role: 'Pengarah', name: 'Prof. Dr. Toni Toharudin, S.Si., M.Sc.' },
      { role: 'Penanggung Jawab', name: 'Dr. Laksmi Dewi, M.Pd.' },
      { role: 'Penyusun Utama', name: 'Dr. Cucun Sutinah, M.Pd., Rizal Listyo Mahardhika, S.Pd., Dwi Kartini, M.Pd.' }
    ]
  },
  {
    id: 'kokurikuler',
    title: 'Panduan Kokurikuler',
    subtitle: 'Kegiatan penguatan karakter',
    description: 'Ringkasan cara merencanakan, melaksanakan, dan menilai kokurikuler di SD, termasuk Gerakan 7 Kebiasaan Anak Indonesia Hebat.',
    fase: 'Fase A, B & C (Kelas 1 - 6 SD)',
    publisher: 'BSKAP Kemendikdasmen',
    year: '2025',
    icon: 'i-lucide-sprout',
    pembaca: 'Guru dan koordinator kokurikuler',
    team: []
  },
  {
    id: 'asesmen',
    title: 'Panduan Asesmen dan Rapor',
    subtitle: 'Menilai untuk membantu belajar',
    description: 'Ringkasan asesmen formatif dan sumatif, kriteria ketercapaian tujuan pembelajaran, isi rapor, dan pertimbangan kenaikan kelas.',
    fase: 'Fase A, B & C (Kelas 1 - 6 SD)',
    publisher: 'BSKAP Kemendikdasmen',
    year: '2025 (Edisi Revisi)',
    icon: 'i-lucide-clipboard-check',
    pembaca: 'Guru kelas dan guru mapel',
    team: []
  },
  {
    id: 'menulis',
    title: 'Panduan Keterampilan Menulis SD',
    subtitle: 'Dari memegang pensil sampai menulis fasih',
    description: 'Ringkasan tahap pramenulis, menulis awal, dan menulis fasih, lengkap dengan contoh kegiatan kelas dan indikator penilaiannya.',
    fase: 'Fase A, B & C (Kelas 1 - 6 SD)',
    publisher: 'Kemendikdasmen',
    year: '2026',
    icon: 'i-lucide-pencil-line',
    pembaca: 'Guru dan orang tua kelas awal',
    team: []
  }
]
