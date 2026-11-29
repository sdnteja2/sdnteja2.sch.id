<script setup lang="ts">
import {
  kunjunganBangunan,
  kunjunganPresets,
  kunjunganWalkPoints,
  type KunjunganCameraPreset,
  type KunjunganMode,
  type KunjunganWalkPoint
} from '~/utils/kunjungan'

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

const modes: { value: KunjunganMode, label: string, icon: string }[] = [
  { value: 'lihat', label: 'Lihat', icon: 'i-lucide-rotate-3d' },
  { value: 'jelajah', label: 'Jelajah', icon: 'i-lucide-footprints' }
]

const mode = ref<KunjunganMode>('lihat')
const activePreset = ref<KunjunganCameraPreset>(kunjunganPresets[0]!)
const walkPoint = ref<KunjunganWalkPoint>(kunjunganWalkPoints[0]!)
const joystick = ref({ x: 0, y: 0 })
const nearbyRoom = ref('')
const isLoaded = ref(false)
const loadPercent = ref(0)
const loadError = ref<string | null>(null)
const showInfo = ref(true)

const setMode = (value: KunjunganMode) => {
  mode.value = value
  // Panel denah menutupi pandangan saat berjalan
  if (value === 'jelajah') showInfo.value = false
}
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
            Jelajahi lingkungan SD Negeri Teja II dari mana saja. Mode <strong>Lihat</strong> untuk melihat dari atas,
            mode <strong>Jelajah</strong> untuk berjalan dan masuk ke ruangan seperti berkunjung langsung.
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
              :mode="mode"
              :walk-point="walkPoint"
              :joystick="joystick"
              @loaded="isLoaded = true"
              @progress="(p: number) => (loadPercent = p)"
              @error="(msg: string) => (loadError = msg)"
              @room="(label: string) => (nearbyRoom = label)"
            />
          </TresCanvas>
        </ClientOnly>

        <!-- Mode, info sudut pandang & denah -->
        <div class="absolute top-3 left-3 right-3 flex items-start justify-between gap-3 pointer-events-none">
          <div class="space-y-2 max-w-xs">
            <div
              role="group"
              aria-label="Mode kunjungan"
              class="pointer-events-auto inline-flex gap-1 rounded-xl bg-default/90 backdrop-blur p-1 shadow-sm ring ring-default"
            >
              <UButton
                v-for="item in modes"
                :key="item.value"
                :label="item.label"
                :icon="item.icon"
                size="sm"
                :color="mode === item.value ? 'primary' : 'neutral'"
                :variant="mode === item.value ? 'solid' : 'ghost'"
                :aria-pressed="mode === item.value"
                @click="setMode(item.value)"
              />
            </div>

            <div class="pointer-events-auto rounded-xl bg-default/90 backdrop-blur px-3.5 py-2.5 shadow-sm ring ring-default">
              <template v-if="mode === 'lihat'">
                <p class="text-[11px] font-semibold uppercase tracking-wide text-primary">
                  {{ activePreset.label }}
                </p>
                <p class="text-sm text-muted">
                  {{ activePreset.subtitle }}
                </p>
              </template>
              <template v-else>
                <p class="text-[11px] font-semibold uppercase tracking-wide text-primary">
                  Mode Jelajah
                </p>
                <p class="text-sm text-muted pointer-coarse:hidden">
                  <UKbd value="W" /> <UKbd value="A" /> <UKbd value="S" /> <UKbd value="D" /> atau panah untuk berjalan,
                  seret untuk menoleh, tahan <UKbd value="shift" /> untuk berlari.
                </p>
                <p class="text-sm text-muted hidden pointer-coarse:block">
                  Joystick untuk berjalan, geser layar untuk menoleh.
                </p>
              </template>
            </div>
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
          class="absolute top-36 left-3 hidden sm:block w-72 rounded-xl bg-default/90 backdrop-blur p-3.5 shadow-sm ring ring-default"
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
          <p
            v-if="mode === 'lihat'"
            class="mt-3 pt-2 border-t border-default text-[11px] text-dimmed"
          >
            Seret untuk memutar • Gulir untuk zoom • Klik kanan untuk menggeser
          </p>
        </div>

        <!-- Nama ruangan saat berada di dekat pintu -->
        <Transition
          enter-from-class="opacity-0 -translate-y-1"
          leave-to-class="opacity-0 -translate-y-1"
          enter-active-class="transition duration-200"
          leave-active-class="transition duration-200"
        >
          <div
            v-if="mode === 'jelajah' && nearbyRoom"
            class="absolute top-28 sm:top-3 inset-x-0 flex justify-center pointer-events-none"
            aria-live="polite"
          >
            <UBadge
              color="primary"
              size="lg"
              icon="i-lucide-door-open"
              class="shadow-md"
            >
              {{ nearbyRoom }}
            </UBadge>
          </div>
        </Transition>

        <!-- Joystick (hanya layar sentuh) -->
        <div
          v-if="mode === 'jelajah' && isLoaded"
          class="absolute left-4 bottom-20 hidden pointer-coarse:block"
        >
          <KunjunganJoystick v-model="joystick" />
        </div>

        <!-- Pilihan sudut kamera / titik awal jelajah -->
        <nav
          :aria-label="mode === 'lihat' ? 'Sudut pandang kamera' : 'Titik awal jelajah'"
          class="absolute bottom-3 inset-x-3 flex justify-center"
        >
          <div class="flex gap-1.5 overflow-x-auto rounded-xl bg-default/90 backdrop-blur p-1.5 shadow-sm ring ring-default max-w-full">
            <template v-if="mode === 'lihat'">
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
            </template>
            <template v-else>
              <UButton
                v-for="point in kunjunganWalkPoints"
                :key="point.id"
                :label="point.label"
                :icon="point.icon"
                size="sm"
                class="shrink-0"
                :color="walkPoint.id === point.id ? 'primary' : 'neutral'"
                :variant="walkPoint.id === point.id ? 'solid' : 'ghost'"
                @click="walkPoint = point"
              />
            </template>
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
