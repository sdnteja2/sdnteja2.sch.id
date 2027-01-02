<script setup lang="ts">
useSeoMeta({
  title: 'Panduan Sekolah',
  description:
    'Panduan untuk orang tua, warga, dan guru SD Negeri Teja II: layanan sekolah, kokurikuler, asesmen, menulis, dan IPAS.',
  ogTitle: 'Panduan Sekolah | SDN Teja II',
  ogDescription:
    'Panduan untuk orang tua, warga, dan guru SD Negeri Teja II: layanan sekolah, kokurikuler, asesmen, menulis, dan IPAS.'
})

defineOgImage('Sekolah', {
  page: 'Panduan',
  title: 'Panduan Sekolah',
  description:
    'Panduan untuk orang tua, warga, dan guru SD Negeri Teja II.'
})

const { data: bab } = await useAsyncData('panduan-bab', () => queryCollection('panduan').select('guide', 'readTime').all(), { default: () => [] })

const guidesList = computed(() => PANDUAN.map((p) => {
  const milik = bab.value.filter(b => b.guide === p.id)
  return {
    ...p,
    to: `/publikasi/panduan/${p.id}`,
    chaptersCount: milik.length,
    totalReadTime: `${milik.reduce((n, b) => n + (parseInt(b.readTime ?? '') || 0), 0)} Menit`
  }
}))
</script>

<template>
  <div class="py-8 sm:py-12">
    <UContainer class="space-y-10">
      <!-- Breadcrumb & Header -->
      <div class="space-y-3">
        <div class="flex items-center gap-2 text-sm text-muted">
          <NuxtLink
            to="/"
            class="hover:text-highlighted transition-colors"
          >
            Home
          </NuxtLink>
          <span>/</span>
          <NuxtLink
            to="/publikasi"
            class="hover:text-highlighted transition-colors"
          >
            Publikasi
          </NuxtLink>
          <span>/</span>
          <span class="text-highlighted font-medium">Panduan</span>
        </div>

        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-highlighted">
              Panduan Sekolah
            </h1>
            <p class="text-muted text-base sm:text-lg mt-1 max-w-2xl">
              Untuk orang tua, warga, dan guru. Panduan guru diringkas dari dokumen resmi Kementerian Pendidikan Dasar dan Menengah.
            </p>
          </div>

          <UBadge
            variant="subtle"
            color="neutral"
            size="md"
            class="self-start md:self-auto"
          >
            Total: {{ guidesList.length }} Panduan
          </UBadge>
        </div>
      </div>

      <!-- Guide Cards Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <UCard
          v-for="guide in guidesList"
          :key="guide.id"
          variant="subtle"
          class="hover:ring-primary/50 hover:shadow-md transition-all"
          :ui="{ body: 'divide-y divide-default/60' }"
        >
          <div class="pb-4 space-y-4">
            <div class="flex items-center gap-3">
              <div class="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <UIcon
                  :name="guide.icon"
                  class="size-6"
                />
              </div>
              <div class="min-w-0">
                <span class="text-xs font-semibold text-primary uppercase tracking-wide block truncate">
                  {{ guide.subtitle }}
                </span>
                <NuxtLink
                  :to="guide.to"
                  class="block text-lg font-bold text-highlighted hover:text-primary transition-colors leading-snug"
                >
                  {{ guide.title }}
                </NuxtLink>
              </div>
            </div>

            <div class="flex flex-wrap gap-1.5">
              <UBadge
                variant="subtle"
                color="primary"
                size="xs"
                icon="i-lucide-layers"
              >
                {{ guide.fase }}
              </UBadge>
              <UBadge
                variant="subtle"
                color="neutral"
                size="xs"
                icon="i-lucide-book-copy"
              >
                {{ guide.chaptersCount }} Bab
              </UBadge>
            </div>

            <p class="text-sm text-muted leading-relaxed">
              {{ guide.description }}
            </p>
          </div>

          <div class="py-3 flex items-center justify-between text-xs text-muted">
            <span class="flex items-center gap-1.5">
              <UIcon
                name="i-lucide-landmark"
                class="size-3.5"
              />
              {{ guide.publisher }} · {{ guide.year }}
            </span>
            <span class="flex items-center gap-1.5">
              <UIcon
                name="i-lucide-clock"
                class="size-3.5"
              />
              {{ guide.totalReadTime }}
            </span>
          </div>

          <div class="pt-4">
            <UButton
              :to="guide.to"
              label="Baca Panduan"
              icon="i-lucide-book-open"
              trailing-icon="i-lucide-arrow-right"
              color="primary"
              variant="solid"
              size="sm"
              block
            />
          </div>
        </UCard>
      </div>
    </UContainer>
  </div>
</template>
