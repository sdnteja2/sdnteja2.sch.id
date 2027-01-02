<script setup lang="ts">
const { data, status, refresh } = useFetch<Prestasi[]>('/api/prestasi', { server: false, lazy: true })

const title = 'Prestasi Murid'
const description = 'Raihan lomba murid SD Negeri Teja II dalam bidang akademik, olahraga, seni, dan keagamaan.'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
defineOgImage('Sekolah', { page: 'Prestasi', title, description })
</script>

<template>
  <div class="py-8 sm:py-12">
    <UContainer class="space-y-8">
      <div class="space-y-5">
        <UBreadcrumb :items="[{ label: 'Home', to: '/' }, { label: 'Publikasi', to: '/publikasi' }, { label: 'Prestasi' }]" />
        <div>
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-highlighted">
            Prestasi Murid
          </h1>
          <p class="text-muted text-base sm:text-lg mt-2 max-w-2xl">
            Raihan lomba murid SD Negeri Teja II.
          </p>
        </div>
      </div>

      <UAlert
        v-if="status === 'error'"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Data prestasi belum bisa dimuat"
        :actions="[{ label: 'Coba Lagi', onClick: () => refresh() }]"
      />
      <UPageGrid
        v-else-if="!data"
        aria-busy="true"
      >
        <USkeleton
          v-for="i in 3"
          :key="i"
          class="h-44"
        />
      </UPageGrid>
      <UEmpty
        v-else-if="!data.length"
        icon="i-lucide-trophy"
        title="Belum ada prestasi yang ditampilkan"
      />
      <UPageGrid v-else>
        <UCard
          v-for="p in data"
          :key="`${p.tahun}-${p.lomba}-${p.peringkat}-${p.peserta}`"
        >
          <img
            v-if="p.foto.startsWith('https://')"
            :src="p.foto"
            :alt="`Foto ${p.peringkat} lomba ${p.lomba}`"
            loading="lazy"
            class="w-full aspect-video object-cover rounded-md mb-4"
          >
          <p class="text-sm font-semibold text-primary">
            {{ p.peringkat }}
          </p>
          <h2 class="text-xl font-bold text-highlighted">
            Lomba {{ p.lomba }}
          </h2>
          <p class="text-sm text-muted mt-1">
            {{ [p.tingkat && `Tingkat ${p.tingkat}`, p.jenis, p.tahun].filter(Boolean).join(', ') }}
          </p>
          <p
            v-if="p.peserta"
            class="text-sm mt-3"
          >
            {{ p.peserta }}
          </p>
          <p
            v-if="p.penyelenggara"
            class="text-sm text-muted mt-3"
          >
            Penyelenggara: {{ p.penyelenggara }}
          </p>
        </UCard>
      </UPageGrid>
    </UContainer>
  </div>
</template>
