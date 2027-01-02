<script setup lang="ts">
const { data: page } = await useAsyncData('home-index', () =>
  queryCollection('index').first()
)

const { data: facilitiesData } = await useAsyncData('home-facilities', () =>
  queryCollection('facilities').first()
)

const { data: alumniData } = await useAsyncData('home-alumni', () =>
  queryCollection('alumni').first()
)
// Yang berlaku adalah lembar ALUMNI (lewat D1). Isi Nuxt Content hanya untuk HTML awal dan cadangan.
type Alumni = NonNullable<typeof alumniData.value>['items']
const { data: alumniSpreadsheet } = useSimpanan<Alumni>('/api/situs/alumni')

useSeoMeta({
  title: page.value?.title || 'Berkarakter, Cerdas & Berakhlak Mulia',
  description:
    page.value?.description
    || 'Website resmi SD Negeri Teja II, Kecamatan Rajagaluh, Kabupaten Majalengka. Sekolah ramah anak yang menumbuhkan karakter dan potensi siswa.',
  ogTitle: `${page.value?.title || 'Berkarakter, Cerdas & Berakhlak Mulia'} | SDN Teja II`,
  ogDescription:
    page.value?.description
    || 'Website resmi SD Negeri Teja II, Kecamatan Rajagaluh, Kabupaten Majalengka. Sekolah ramah anak yang menumbuhkan karakter dan potensi siswa.'
})

defineOgImage('Sekolah', {
  page: 'Beranda',
  title: page.value?.title || 'SD Negeri Teja II',
  description: page.value?.description || 'Sekolah ramah anak berkarakter, cerdas, dan berakhlak mulia di Rajagaluh, Majalengka.'
})
</script>

<template>
  <div>
    <!-- CTA Kunjungan Virtual 3D -->
    <HomeKunjunganCta />

    <!-- Hero Section -->
    <HomeHero :data="page?.hero" />

    <!-- Selayang Pandang & Visi Misi Tujuan Section -->
    <HomeProfile :data="page?.profile" />

    <!-- Fasilitas Sekolah Carousel Section -->
    <HomeFacilities
      :section="page?.facilities_section"
      :items="facilitiesData?.items"
    />

    <!-- Alumni Section -->
    <HomeAlumni
      :section="page?.alumni_section"
      :items="alumniSpreadsheet?.length ? alumniSpreadsheet : alumniData?.items"
    />
  </div>
</template>
