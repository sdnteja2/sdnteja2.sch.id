<script setup lang="ts">
import {
  kunjunganBangunan,
  kunjunganInfoPoints,
  kunjunganPresets,
  kunjunganRoomInfo,
  kunjunganWalkPoints,
  type KunjunganCameraPreset,
  type KunjunganInfo,
  type KunjunganMode,
  type KunjunganQuality,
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
const sound = ref(true)
const pose = ref({ x: 0, z: 0, yaw: 0 })

const setMode = (value: KunjunganMode) => {
  mode.value = value
  // Panel denah menutupi pandangan saat berjalan
  if (value === 'jelajah') showInfo.value = false
}

// ----- Kualitas tampilan -----
// Ditentukan sekali saat halaman dibuka (pilihan tersimpan, atau otomatis "ringan" untuk perangkat
// dengan CPU/RAM kecil). Kanvas baru dipasang setelah itu agar model tidak dimuat dua kali.
const QUALITY_KEY = 'kunjungan-kualitas'
const quality = ref<KunjunganQuality>('tinggi')
const qualityReady = ref(false)

onMounted(() => {
  let saved: string | null = null
  try {
    saved = localStorage.getItem(QUALITY_KEY)
  } catch {
    saved = null
  }
  if (saved === 'tinggi' || saved === 'ringan') {
    quality.value = saved
  } else {
    const nav = navigator as Navigator & { deviceMemory?: number }
    if ((nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4) quality.value = 'ringan'
  }
  qualityReady.value = true
})

const toggleQuality = () => {
  quality.value = quality.value === 'tinggi' ? 'ringan' : 'tinggi'
  // Kanvas dipasang ulang (lihat :key), jadi model dimuat ulang dari cache browser
  isLoaded.value = false
  loadPercent.value = 0
  loadError.value = null
  try {
    localStorage.setItem(QUALITY_KEY, quality.value)
  } catch {
    // Penyimpanan diblokir: pilihan tetap berlaku sampai halaman ditutup
  }
}

// ----- Keterangan ruangan & titik info (mode Jelajah) -----
const { data: siswa } = await useAsyncData('kunjungan-siswa', () => queryCollection('siswa').first())
const { data: rombelTerbaru } = useSimpanan<NonNullable<typeof siswa.value>['rombels']>('/api/situs/siswa')
const { data: kepsek } = await useAsyncData('kunjungan-kepsek', () =>
  queryCollection('guru').where('role', '=', 'Kepala Sekolah').first()
)

const activeInfo = computed<KunjunganInfo | null>(() => {
  if (mode.value !== 'jelajah') return null
  const room = nearbyRoom.value
  if (room) {
    const rombel = (rombelTerbaru.value?.length ? rombelTerbaru.value : siswa.value?.rombels)?.find(r => room === r.rombel || room.startsWith(`${r.rombel} `))
    if (rombel) {
      return {
        title: room,
        icon: 'i-lucide-school',
        text: `${rombel.total} siswa (${rombel.male} laki-laki, ${rombel.female} perempuan). Wali kelas: ${rombel.wali}.`,
        link: { label: 'Data Siswa', to: '/data/siswa' }
      }
    }
    const info = kunjunganRoomInfo[room]
    if (!info) return { title: room, icon: 'i-lucide-door-open', text: '' }
    const text = room === 'Ruang Kepala Sekolah' && kepsek.value?.name
      ? `${info.text} Kepala sekolah: ${kepsek.value.name}.`
      : info.text
    return { title: room, ...info, text }
  }
  const { x, z } = pose.value
  return kunjunganInfoPoints.find(point => Math.hypot(point.position[0] - x, point.position[1] - z) <= point.radius) ?? null
})

// ----- Layar penuh -----
// Fullscreen API dipakai bila tersedia (laptop, Android, iPad). iPhone tidak mendukung layar penuh untuk
// elemen selain video, jadi penampil dibuat menutupi seluruh layar dengan CSS sebagai gantinya.
type FullscreenElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }
type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
}

const viewer = useTemplateRef<HTMLDivElement>('viewer')
const nativeFullscreen = ref(false)
const pseudoFullscreen = ref(false)
const isFullscreen = computed(() => nativeFullscreen.value || pseudoFullscreen.value)

const syncFullscreen = () => {
  const doc = document as FullscreenDocument
  nativeFullscreen.value = !!(doc.fullscreenElement ?? doc.webkitFullscreenElement)
}

const toggleFullscreen = async () => {
  const el = viewer.value as FullscreenElement | null
  const doc = document as FullscreenDocument
  if (!el) return
  if (pseudoFullscreen.value) {
    pseudoFullscreen.value = false
    return
  }
  if (nativeFullscreen.value) {
    if (doc.exitFullscreen) await doc.exitFullscreen()
    else await doc.webkitExitFullscreen?.()
    return
  }
  try {
    if (el.requestFullscreen) await el.requestFullscreen()
    else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen()
    else pseudoFullscreen.value = true
  } catch {
    pseudoFullscreen.value = true
  }
}

const onFullscreenKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && pseudoFullscreen.value) pseudoFullscreen.value = false
}

// Halaman di belakang tidak ikut tergulir saat penampil menutupi layar
watch(pseudoFullscreen, (active) => {
  document.documentElement.style.overflow = active ? 'hidden' : ''
})

onMounted(() => {
  document.addEventListener('fullscreenchange', syncFullscreen)
  document.addEventListener('webkitfullscreenchange', syncFullscreen)
  window.addEventListener('keydown', onFullscreenKey)
})

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', syncFullscreen)
  document.removeEventListener('webkitfullscreenchange', syncFullscreen)
  window.removeEventListener('keydown', onFullscreenKey)
  document.documentElement.style.overflow = ''
})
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
      <div
        ref="viewer"
        class="overflow-hidden bg-[#f6c79c]"
        :class="isFullscreen
          ? 'fixed inset-0 z-60 h-dvh w-full'
          : 'relative h-[75vh] min-h-[460px] rounded-2xl border border-default'"
      >
        <ClientOnly>
          <TresCanvas
            v-if="qualityReady"
            :key="quality"
            clear-color="#f6c79c"
            :shadows="quality === 'tinggi'"
            render-mode="on-demand"
            :dpr="quality === 'tinggi' ? [1, 1.5] : 1"
          >
            <KunjunganSchoolScene
              :active-preset="activePreset"
              :mode="mode"
              :walk-point="walkPoint"
              :joystick="joystick"
              :quality="quality"
              :sound="sound"
              @loaded="isLoaded = true"
              @progress="(p: number) => (loadPercent = p)"
              @error="(msg: string) => (loadError = msg)"
              @room="(label: string) => (nearbyRoom = label)"
              @pose="(value: { x: number, z: number, yaw: number }) => (pose = value)"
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

          <div class="pointer-events-auto flex flex-wrap justify-end gap-1.5">
            <UTooltip
              :text="isFullscreen ? 'Keluar dari layar penuh' : 'Layar penuh'"
              :portal="false"
            >
              <UButton
                :icon="isFullscreen ? 'i-lucide-minimize' : 'i-lucide-maximize'"
                color="neutral"
                variant="subtle"
                size="sm"
                class="shadow-sm"
                :aria-label="isFullscreen ? 'Keluar dari layar penuh' : 'Tampilkan layar penuh'"
                :aria-pressed="isFullscreen"
                @click="toggleFullscreen"
              />
            </UTooltip>
            <UTooltip
              :text="quality === 'tinggi' ? 'Ganti ke mode ringan (tanpa bayangan, lebih hemat)' : 'Ganti ke kualitas tinggi (dengan bayangan)'"
              :portal="false"
            >
              <UButton
                :label="quality === 'tinggi' ? 'Kualitas Tinggi' : 'Mode Ringan'"
                :icon="quality === 'tinggi' ? 'i-lucide-sparkles' : 'i-lucide-zap'"
                color="neutral"
                variant="subtle"
                size="sm"
                class="shadow-sm"
                :ui="{ label: 'hidden sm:inline' }"
                :aria-label="quality === 'tinggi' ? 'Kualitas tinggi aktif, ganti ke mode ringan' : 'Mode ringan aktif, ganti ke kualitas tinggi'"
                @click="toggleQuality"
              />
            </UTooltip>
            <UButton
              v-if="mode === 'jelajah'"
              :icon="sound ? 'i-lucide-volume-2' : 'i-lucide-volume-x'"
              color="neutral"
              variant="subtle"
              size="sm"
              class="shadow-sm"
              :aria-label="sound ? 'Matikan suara langkah' : 'Nyalakan suara langkah'"
              :aria-pressed="sound"
              @click="sound = !sound"
            />
            <UButton
              :label="showInfo ? 'Tutup Info' : 'Info Denah'"
              :icon="showInfo ? 'i-lucide-x' : 'i-lucide-info'"
              color="neutral"
              variant="subtle"
              size="sm"
              class="shadow-sm"
              :ui="{ label: 'hidden sm:inline' }"
              @click="showInfo = !showInfo"
            />
          </div>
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

        <!-- Keterangan ruangan / titik info -->
        <Transition
          enter-from-class="opacity-0 translate-y-1"
          leave-to-class="opacity-0 translate-y-1"
          enter-active-class="transition duration-200"
          leave-active-class="transition duration-200"
        >
          <div
            v-if="activeInfo"
            :key="activeInfo.title"
            class="absolute inset-x-3 top-36 sm:inset-x-auto sm:top-auto sm:bottom-20 sm:right-3 sm:w-80 rounded-xl bg-default/95 backdrop-blur p-3.5 shadow-md ring ring-default"
            aria-live="polite"
          >
            <div class="flex items-start gap-2.5">
              <UIcon
                :name="activeInfo.icon"
                class="size-5 shrink-0 text-primary mt-0.5"
              />
              <div class="min-w-0 space-y-1">
                <p class="text-sm font-bold text-highlighted">
                  {{ activeInfo.title }}
                </p>
                <p
                  v-if="activeInfo.text"
                  class="text-xs text-muted leading-relaxed"
                >
                  {{ activeInfo.text }}
                </p>
                <UButton
                  v-if="activeInfo.link"
                  :to="activeInfo.link.to"
                  :label="activeInfo.link.label"
                  trailing-icon="i-lucide-arrow-right"
                  size="xs"
                  variant="link"
                  class="px-0"
                />
              </div>
            </div>
          </div>
        </Transition>

        <!-- Peta mini (mode Jelajah) -->
        <div
          v-if="mode === 'jelajah' && isLoaded"
          class="absolute right-3 bottom-20 sm:bottom-auto sm:top-14 pointer-events-none"
        >
          <KunjunganMinimap :pose="pose" />
        </div>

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
