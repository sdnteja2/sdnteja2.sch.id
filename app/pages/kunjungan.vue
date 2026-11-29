<script setup lang="ts">
import { kunjunganBangunan, kunjunganPresets, type KunjunganCameraPreset } from '~/utils/kunjungan'

useSeoMeta({
  title: 'Kunjungan Virtual 3D',
  description: 'Jelajahi lingkungan SD Negeri Teja II secara 3D: bangunan kelas, lapangan upacara, perpustakaan, UKS, dan gerbang sekolah.',
  ogTitle: 'Kunjungan Virtual 3D | SDN Teja II',
  ogDescription: 'Jelajahi lingkungan SD Negeri Teja II secara 3D langsung dari browser.'
})

defineOgImage('Sekolah', {
  page: 'Kunjungan',
  title: 'Kunjungan Virtual 3D',
  description: 'Jelajahi bangunan, lapangan, dan fasilitas SD Negeri Teja II secara 3D langsung dari browser.'
})

const breadcrumbItems = [
  { label: 'Home', to: '/', icon: 'i-lucide-home' },
  { label: 'Kunjungan Virtual 3D' }
]

const activePreset = ref<KunjunganCameraPreset>(kunjunganPresets[0]!)
const isLoaded = ref(false)
const loadPercent = ref(0)
const loadError = ref<string | null>(null)
const showInfo = ref(true)
</script>

<template>
  <div class="py-6 sm:py-10">
    <UContainer class="space-y-5">
      <UBreadcrumb :items="breadcrumbItems" />

      <div class="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div class="space-y-1.5">
          <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-highlighted">
            Kunjungan Virtual 3D
          </h1>
          <p class="text-muted max-w-2xl">
            Jelajahi lingkungan SD Negeri Teja II dari mana saja. Seret untuk memutar, gulir atau cubit untuk memperbesar,
            dan pilih sudut pandang di bagian bawah.
          </p>
        </div>
        <UBadge
          color="primary"
          variant="subtle"
          icon="i-lucide-box"
          class="self-start md:self-auto"
        >
          Model 3D berdasarkan denah sekolah
        </UBadge>
      </div>

      <!-- Penampil 3D -->
      <div class="relative h-[75vh] min-h-[460px] rounded-2xl border border-default overflow-hidden bg-[#f6c79c]">
        <ClientOnly>
          <TresCanvas
            clear-color="#f6c79c"
            shadows
            render-mode="on-demand"
            :dpr="[1, 1.5]"
          >
            <KunjunganSchoolScene
              :active-preset="activePreset"
              @loaded="isLoaded = true"
              @progress="(p: number) => (loadPercent = p)"
              @error="(msg: string) => (loadError = msg)"
            />
          </TresCanvas>
        </ClientOnly>

        <!-- Info sudut pandang & denah -->
        <div class="absolute top-3 left-3 right-3 flex items-start justify-between gap-3 pointer-events-none">
          <div class="pointer-events-auto rounded-xl bg-default/90 backdrop-blur px-3.5 py-2.5 shadow-sm ring ring-default max-w-xs">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-primary">
              {{ activePreset.label }}
            </p>
            <p class="text-sm text-muted">
              {{ activePreset.subtitle }}
            </p>
          </div>
          <UButton
            :label="showInfo ? 'Tutup Info' : 'Info Denah'"
            :icon="showInfo ? 'i-lucide-x' : 'i-lucide-info'"
            color="neutral"
            variant="subtle"
            size="sm"
            class="pointer-events-auto shadow-sm"
            @click="showInfo = !showInfo"
          />
        </div>

        <div
          v-if="showInfo"
          class="absolute top-20 left-3 hidden sm:block w-72 rounded-xl bg-default/90 backdrop-blur p-3.5 shadow-sm ring ring-default"
        >
          <p class="text-sm font-bold text-highlighted mb-2">
            Bangunan
          </p>
          <ul class="space-y-1.5 text-xs text-muted">
            <li
              v-for="item in kunjunganBangunan"
              :key="item.nama"
            >
              <span class="font-semibold text-highlighted">{{ item.nama }}:</span> {{ item.isi }}
            </li>
          </ul>
          <p class="mt-3 pt-2 border-t border-default text-[11px] text-dimmed">
            Seret untuk memutar • Gulir untuk zoom • Klik kanan untuk menggeser
          </p>
        </div>

        <!-- Pilihan sudut kamera -->
        <nav
          aria-label="Sudut pandang kamera"
          class="absolute bottom-3 inset-x-3 flex justify-center"
        >
          <div class="flex gap-1.5 overflow-x-auto rounded-xl bg-default/90 backdrop-blur p-1.5 shadow-sm ring ring-default max-w-full">
            <UButton
              v-for="preset in kunjunganPresets"
              :key="preset.id"
              :label="preset.label"
              :icon="preset.icon"
              size="sm"
              class="shrink-0"
              :color="activePreset.id === preset.id ? 'primary' : 'neutral'"
              :variant="activePreset.id === preset.id ? 'solid' : 'ghost'"
              @click="activePreset = preset"
            />
          </div>
        </nav>

        <!-- Status memuat -->
        <div
          v-if="!isLoaded || loadError"
          class="absolute inset-0 grid place-items-center bg-default/60 backdrop-blur-sm"
        >
          <div class="w-72 rounded-xl bg-default p-5 shadow-md ring ring-default text-center space-y-3">
            <template v-if="loadError">
              <UIcon
                name="i-lucide-triangle-alert"
                class="size-8 text-error"
              />
              <p class="text-sm text-highlighted">
                Model 3D gagal dimuat.
              </p>
              <p class="text-xs text-muted">
                {{ loadError }}
              </p>
            </template>
            <template v-else>
              <UIcon
                name="i-lucide-box"
                class="size-8 text-primary animate-pulse"
              />
              <p class="text-sm font-medium text-highlighted">
                Memuat model 3D SDN Teja II…
              </p>
              <UProgress
                :model-value="loadPercent"
                size="sm"
              />
              <p class="text-xs text-muted">
                {{ loadPercent }}%
              </p>
            </template>
          </div>
        </div>
      </div>
    </UContainer>
  </div>
</template>
