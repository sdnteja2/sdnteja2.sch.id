<script setup lang="ts">
import type { SplitterItem } from '@nuxt/ui'

const route = useRoute()
const colorMode = useColorMode()
const isInfoDrawerOpen = ref(false)

const splitterItems: SplitterItem[] = [
  { slot: 'info', defaultSize: 28, minSize: 18, maxSize: 45, collapsible: true },
  { slot: 'viewer', defaultSize: 72, minSize: 50 }
]

interface BukuItem {
  title: string
  path: string
  kelas: string
  pelajaran: string
  link?: string
  tipe?: string
  image?: string
  driveId?: string
  pdfUrl?: string
}

const { data: buku } = await useAsyncData(
  `buku-${route.path}`,
  async () => {
    return (await queryCollection('buku').path(route.path).first()) as BukuItem | null
  },
  {
    getCachedData(key, nuxtApp) {
      if (nuxtApp.payload.data[key] || nuxtApp.static.data[key]) {
        return nuxtApp.payload.data[key] || nuxtApp.static.data[key]
      }
      if (import.meta.client) {
        try {
          const item = localStorage.getItem(`sdnteja2-cache-v2-${key}`)
          if (item) return JSON.parse(item)
        } catch {
          // Ignore storage error
        }
      }
    }
  }
)

watch(
  buku,
  (val) => {
    if (import.meta.client && val) {
      try {
        localStorage.setItem(`sdnteja2-cache-v2-buku-${route.path}`, JSON.stringify(val))
      } catch {
        // Ignore storage error
      }
    }
  },
  { immediate: true }
)

if (!buku.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Buku tidak ditemukan',
    fatal: true
  })
}

function extractDriveId(url: string | undefined): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (/^[a-zA-Z0-9_-]{25,}$/.test(trimmed)) return trimmed
  const match = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/)
  return match ? match[1] : null
}

// Urutan sumber: pdfUrl (server statis, paling ringan) → Google Drive → link biasa
const pdfProvider = computed<'gdrive' | 'url'>(() => {
  if (buku.value?.pdfUrl) return 'url'
  if (buku.value?.driveId) return 'gdrive'
  if (buku.value?.link && extractDriveId(buku.value.link)) return 'gdrive'
  return 'url'
})

const pdfSrc = computed(() => {
  if (buku.value?.pdfUrl) return buku.value.pdfUrl
  if (buku.value?.driveId) return buku.value.driveId
  if (buku.value?.link) {
    const dId = extractDriveId(buku.value.link)
    if (dId) return dId
    return buku.value.link
  }
  return ''
})

const externalSourceUrl = computed(() => {
  if (buku.value?.driveId) return `https://drive.google.com/file/d/${buku.value.driveId}/view`
  if (buku.value?.link) return buku.value.link
  if (buku.value?.pdfUrl) return buku.value.pdfUrl
  return ''
})

// Worker pdf.js disajikan dari domain sendiri (bukan unpkg.com) dan dipakai ulang antar-buku.
// pdf.js memakai GlobalWorkerOptions.workerPort bila sudah diisi, jadi viewer baru dipasang setelah siap.
const pdfWorkerReady = ref(false)

onMounted(async () => {
  try {
    const [{ GlobalWorkerOptions }, { default: workerUrl }] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url')
    ])
    if (!GlobalWorkerOptions.workerPort) {
      GlobalWorkerOptions.workerPort = new Worker(workerUrl, { type: 'module' })
    }
  } catch (err) {
    // Tetap jalan dengan worker bawaan viewer
    console.warn('[buku] Gagal menyiapkan worker pdf.js lokal:', err)
  } finally {
    pdfWorkerReady.value = true
  }
})

const breadcrumbItems = computed(() => [
  { label: 'Home', to: '/', icon: 'i-lucide-home' },
  { label: 'Media', to: '/media' },
  { label: 'Buku', to: '/media/buku' },
  { label: buku.value?.title || 'Buku' }
])

useSeoMeta({
  title: buku.value?.title || 'Baca Buku',
  description: `Baca online ${buku.value?.title} (${buku.value?.tipe || 'Buku Teks'}) untuk Kelas ${buku.value?.kelas} di SD Negeri Teja II.`,
  ogTitle: `${buku.value?.title || 'Baca Buku'} | SDN Teja II`,
  ogDescription: `Baca online ${buku.value?.title} Kelas ${buku.value?.kelas} di SD Negeri Teja II.`
})

defineOgImage('Sekolah', {
  page: 'Buku',
  title: buku.value?.title,
  description: `Buku Kurikulum Merdeka Kelas ${buku.value?.kelas} - ${buku.value?.pelajaran}`
})
</script>

<template>
  <div class="py-6 sm:py-10">
    <UContainer class="space-y-5">
      <!-- Breadcrumb -->
      <UBreadcrumb :items="breadcrumbItems" />

      <!-- Title + Actions Header -->
      <div class="p-4 sm:p-5 rounded-2xl border border-default bg-elevated/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-2 min-w-0">
          <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-highlighted truncate">
            {{ buku?.title }}
          </h1>
          <div class="flex items-center gap-2 flex-wrap">
            <UBadge
              color="primary"
              variant="solid"
              size="sm"
              class="font-semibold"
            >
              Kelas {{ buku?.kelas }}
            </UBadge>
            <UBadge
              v-if="buku?.tipe"
              :color="buku?.tipe === 'Buku Guru' ? 'warning' : 'neutral'"
              variant="subtle"
              size="sm"
            >
              {{ buku?.tipe }}
            </UBadge>
            <UBadge
              color="neutral"
              variant="subtle"
              size="sm"
            >
              {{ buku?.pelajaran }}
            </UBadge>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0 flex-wrap">
          <UButton
            label="Info Buku"
            icon="i-lucide-info"
            color="neutral"
            variant="subtle"
            size="sm"
            class="md:hidden"
            @click="isInfoDrawerOpen = true"
          />
          <UButton
            to="/media/buku"
            label="Katalog Buku"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="subtle"
            size="sm"
          />
          <UButton
            v-if="externalSourceUrl"
            :to="externalSourceUrl"
            target="_blank"
            rel="noopener noreferrer"
            label="Buka Sumber"
            icon="i-lucide-external-link"
            trailing
            color="primary"
            variant="subtle"
            size="sm"
          />
        </div>
      </div>

      <!-- Resizable Layout: Info Panel + PDF Viewer -->
      <USplitter
        id="buku-viewer-layout"
        auto-save-id="buku-viewer-layout"
        class="h-[80vh] sm:h-[85vh] rounded-2xl border border-default overflow-hidden"
        :items="splitterItems"
        :ui="{
          handle: 'data-[orientation=horizontal]:w-1.5 data-[orientation=vertical]:h-1.5 bg-border/60 hover:bg-primary transition-colors data-[state=drag]:bg-primary cursor-col-resize'
        }"
      >
        <!-- Info side panel -->
        <template #info>
          <div class="h-full w-full overflow-y-auto p-4 sm:p-5 bg-elevated/30 space-y-5">
            <!-- Cover: sticky di dalam scroll container panel info -->
            <div
              v-if="buku?.image"
              class="sticky top-0 z-10 rounded-xl overflow-hidden border border-default aspect-[3/4] bg-muted/20 shadow-sm"
            >
              <NuxtImg
                :src="buku.image"
                :alt="buku.title"
                format="webp"
                class="w-full h-full object-cover"
                loading="lazy"
              />
            </div>

            <div class="space-y-3">
              <h3 class="text-sm font-bold text-highlighted">
                Detail Buku
              </h3>
              <dl class="space-y-2 text-sm">
                <div class="flex justify-between gap-2">
                  <dt class="text-muted">
                    Mata Pelajaran
                  </dt>
                  <dd class="text-highlighted font-medium text-right">
                    {{ buku?.pelajaran }}
                  </dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-muted">
                    Kelas
                  </dt>
                  <dd class="text-highlighted font-medium">
                    {{ buku?.kelas }}
                  </dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-muted">
                    Tipe
                  </dt>
                  <dd class="text-highlighted font-medium">
                    {{ buku?.tipe || 'Buku Teks' }}
                  </dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-muted">
                    Kurikulum
                  </dt>
                  <dd class="text-highlighted font-medium">
                    Merdeka
                  </dd>
                </div>
              </dl>
            </div>

            <USeparator />

            <UButton
              v-if="externalSourceUrl"
              :to="externalSourceUrl"
              target="_blank"
              rel="noopener noreferrer"
              label="Unduh / Buka di Tab Baru"
              icon="i-lucide-download"
              color="primary"
              variant="subtle"
              size="sm"
              block
            />

            <p class="text-xs text-muted leading-relaxed">
              Geser tepi panel ini untuk mengubah lebar tampilan sesuai kenyamanan membaca Anda.
            </p>
          </div>
        </template>

        <!-- PDF viewer panel -->
        <template #viewer>
          <div class="h-full w-full bg-muted">
            <ClientOnly>
              <div
                v-if="pdfSrc && !pdfWorkerReady"
                class="h-full flex flex-col items-center justify-center gap-3"
              >
                <UIcon
                  name="i-lucide-loader"
                  class="size-10 text-primary animate-spin"
                />
                <p class="text-highlighted font-medium text-base">
                  Memuat Penampil Buku PDF...
                </p>
              </div>
              <NuxtPdfKit
                v-else-if="pdfSrc"
                :src="pdfSrc"
                :provider="pdfProvider"
                :theme="colorMode.value === 'dark' ? 'dark' : 'light'"
                :responsive="true"
                initial-view-mode="single"
                initial-scroll-mode="vertical"
                class="h-full w-full"
                :toolbar="{
                  sidebar: true,
                  pageNavigation: true,
                  zoom: true,
                  search: true,
                  rotate: true,
                  print: true,
                  download: true,
                  fullscreen: true,
                  themeToggle: true
                }"
              />
              <UEmpty
                v-else
                icon="i-lucide-file-warning"
                title="Berkas PDF Tidak Tersedia"
                description="Tautan unduh atau pratinjau untuk dokumen ini belum terhubung."
                class="h-full"
                :actions="[{ label: 'Kembali ke Katalog Buku', icon: 'i-lucide-arrow-left', to: '/media/buku', color: 'neutral', variant: 'subtle' }]"
              />

              <template #fallback>
                <div class="h-full flex flex-col items-center justify-center gap-3">
                  <UIcon
                    name="i-lucide-loader"
                    class="size-10 text-primary animate-spin"
                  />
                  <p class="text-highlighted font-medium text-base">
                    Memuat Penampil Buku PDF...
                  </p>
                  <p class="text-muted text-xs">
                    Menyiapkan halaman dan dokumen PDF.
                  </p>
                </div>
              </template>
            </ClientOnly>
          </div>
        </template>
      </USplitter>

      <!-- Drawer untuk info buku pada perangkat mobile -->
      <UDrawer
        v-model:open="isInfoDrawerOpen"
        title="Detail Buku"
        :description="buku?.title"
      >
        <template #body>
          <div class="space-y-4 p-1">
            <div
              v-if="buku?.image"
              class="max-w-[200px] mx-auto rounded-xl overflow-hidden border border-default aspect-[3/4] bg-muted/20"
            >
              <NuxtImg
                :src="buku.image"
                :alt="buku.title"
                format="webp"
                class="w-full h-full object-cover"
                loading="lazy"
              />
            </div>

            <dl class="space-y-2 text-sm">
              <div class="flex justify-between gap-2">
                <dt class="text-muted">
                  Mata Pelajaran
                </dt>
                <dd class="text-highlighted font-medium text-right">
                  {{ buku?.pelajaran }}
                </dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-muted">
                  Kelas
                </dt>
                <dd class="text-highlighted font-medium">
                  {{ buku?.kelas }}
                </dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-muted">
                  Tipe
                </dt>
                <dd class="text-highlighted font-medium">
                  {{ buku?.tipe || 'Buku Teks' }}
                </dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-muted">
                  Kurikulum
                </dt>
                <dd class="text-highlighted font-medium">
                  Merdeka
                </dd>
              </div>
            </dl>

            <USeparator />

            <UButton
              v-if="externalSourceUrl"
              :to="externalSourceUrl"
              target="_blank"
              rel="noopener noreferrer"
              label="Unduh / Buka di Tab Baru"
              icon="i-lucide-download"
              color="primary"
              variant="subtle"
              size="sm"
              block
            />
          </div>
        </template>
      </UDrawer>
    </UContainer>
  </div>
</template>
