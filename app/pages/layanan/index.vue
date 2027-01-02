<script setup lang="ts">
const kelompok = [
  {
    judul: 'Orang tua dan warga',
    layanan: [
      { title: 'Aduan dan Saran', description: 'Sampaikan masalah atau masukan. Nama boleh dikosongkan.', icon: 'i-lucide-message-square-warning', to: '/layanan/aduan' },
      { title: 'Nilai Rapor', description: 'Lihat nilai anak dengan NISN dan tanggal lahir.', icon: 'i-lucide-file-badge', to: '/layanan/nilai' },
      { title: 'Penerimaan Murid Baru', description: 'Syarat usia, berkas, dan jadwal masuk kelas 1.', icon: 'i-lucide-clipboard-pen', to: '/spmb' },
      { title: 'Penggunaan Dana BOS', description: 'Rincian anggaran sekolah yang bisa dilihat siapa saja.', icon: 'i-lucide-receipt', to: '/data/bos' },
      { title: 'Lokasi dan Kontak', description: 'Alamat, peta, dan cara menghubungi sekolah.', icon: 'i-lucide-map-pin', to: '/data/sekolah#kontak' },
      { title: 'Panduan Orang Tua', description: 'Cara memakai situs ini dan menemani anak belajar.', icon: 'i-lucide-house', to: '/publikasi/panduan/orang-tua' }
    ]
  },
  {
    judul: 'Belajar untuk murid',
    layanan: [
      { title: 'Buku Pelajaran', description: 'Baca buku teks langsung dari HP atau laptop.', icon: 'i-lucide-book-open', to: '/media/buku' },
      { title: 'Video Pelajaran', description: 'Video belajar menurut kelas dan mata pelajaran.', icon: 'i-lucide-circle-play', to: '/media/video' },
      { title: 'Panen Perkalian', description: 'Latihan hafal perkalian 5 menit sehari, kelas 3 sampai 6.', icon: 'i-lucide-calculator', to: 'https://perkalian.permadi.dev' },
      { title: 'Jembatan Kampung', description: 'Petualangan belajar pecahan, kelas 1 sampai 6.', icon: 'i-lucide-chart-pie', to: 'https://jembatan.permadi.dev' },
      { title: 'Detektif Kampung', description: 'Petualangan membaca pemahaman, kelas 1 sampai 6.', icon: 'i-lucide-search', to: 'https://detektif.permadi.dev' },
      { title: 'Libur di Kampung', description: 'Lima permainan belajar untuk mengisi liburan.', icon: 'i-lucide-tent-tree', to: 'https://libur.permadi.dev' }
    ]
  },
  {
    judul: 'Guru dan staf',
    layanan: [
      { title: 'Panduan Guru', description: 'Administrasi, kurikulum, dan strategi mengajar SD.', icon: 'i-lucide-graduation-cap', to: 'https://guru.permadi.dev' },
      { title: 'NILUJI', description: 'Ujian lewat WiFi sekolah, tanpa internet.', icon: 'i-lucide-monitor-check', to: 'https://niluji.permadi.dev' },
      { title: 'NILAPOR', description: 'Nilai dan rapor yang terhubung ke Dapodik.', icon: 'i-lucide-file-badge', to: 'https://nilapor.permadi.dev' }
    ]
  }
]

const title = 'Layanan Sekolah'
const description = 'Semua layanan SD Negeri Teja II untuk orang tua, murid, guru, dan warga dalam satu halaman.'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
defineOgImage('Sekolah', { page: 'Layanan', title, description })
</script>

<template>
  <div class="py-8 sm:py-12">
    <UContainer class="space-y-10">
      <div class="space-y-5">
        <UBreadcrumb :items="[{ label: 'Home', to: '/' }, { label: 'Layanan' }]" />
        <div>
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-highlighted">
            Layanan Sekolah
          </h1>
          <p class="text-muted text-base sm:text-lg mt-2 max-w-2xl">
            Untuk orang tua, murid, guru, dan warga.
          </p>
        </div>
      </div>

      <section
        v-for="k in kelompok"
        :key="k.judul"
        class="space-y-4"
      >
        <h2 class="text-2xl font-bold text-highlighted">
          {{ k.judul }}
        </h2>
        <UPageGrid
          class="sm:grid-cols-2 gap-4 sm:gap-4 lg:gap-4"
          :class="k.layanan.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'"
        >
          <UPageCard
            v-for="l in k.layanan"
            :key="l.to"
            v-bind="l"
            :target="l.to.startsWith('http') ? '_blank' : undefined"
          />
        </UPageGrid>
      </section>
    </UContainer>
  </div>
</template>
