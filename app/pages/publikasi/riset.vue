<script setup lang="ts">
interface Riset { topik: string, judul: string, penulis: string, tahun: number, jurnal: string, link: string, dikutip: number }

const SEMUA = 'Semua topik'
const PER_HALAMAN = 15

const { data, status, refresh } = useSimpanan<Riset[]>('/api/situs/riset')
const cari = ref('')
const topik = ref(SEMUA)
const halaman = ref(1)

const daftarTopik = computed(() => [SEMUA, ...new Set((data.value ?? []).map(r => r.topik))])
const hasil = computed(() => {
  const kata = cari.value.toLowerCase().split(/\s+/).filter(Boolean)
  return (data.value ?? [])
    .filter(r => (topik.value === SEMUA || r.topik === topik.value)
      && kata.every(k => `${r.judul} ${r.penulis} ${r.jurnal} ${r.tahun}`.toLowerCase().includes(k)))
    .sort((a, b) => b.tahun - a.tahun || b.dikutip - a.dikutip)
})
const tampil = computed(() => hasil.value.slice((halaman.value - 1) * PER_HALAMAN, halaman.value * PER_HALAMAN))
watch([cari, topik], () => {
  halaman.value = 1
})

const linkScholar = (judul: string) => `https://scholar.google.com/scholar?q=${encodeURIComponent(judul)}`

const atas = useTemplateRef('atas')
const pindah = (ke: number) => {
  halaman.value = ke
  atas.value?.scrollIntoView({ block: 'start' })
}

const title = 'Riset Pendidikan SD'
const description = 'Hasil penelitian tentang belajar dan mengajar di sekolah dasar, lengkap dengan tautan ke jurnal aslinya.'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
defineOgImage('Sekolah', { page: 'Riset', title, description })
</script>

<template>
  <div class="py-8 sm:py-12">
    <UContainer class="space-y-8">
      <div class="space-y-5">
        <UBreadcrumb :items="[{ label: 'Home', to: '/' }, { label: 'Publikasi', to: '/publikasi' }, { label: 'Riset' }]" />
        <div>
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-highlighted">
            Riset Pendidikan SD
          </h1>
          <p class="text-muted text-base sm:text-lg mt-2 max-w-2xl">
            Penelitian tentang belajar dan mengajar di sekolah dasar. Tekan judulnya untuk membaca di jurnal asli.
          </p>
        </div>
      </div>

      <UAlert
        v-if="status === 'error' && !data"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Daftar riset belum bisa dimuat"
        :actions="[{ label: 'Coba Lagi', onClick: () => refresh() }]"
      />
      <div
        v-else-if="!data"
        aria-busy="true"
        class="space-y-4"
      >
        <USkeleton
          v-for="i in 5"
          :key="i"
          class="h-24"
        />
      </div>
      <div
        v-else
        ref="atas"
        class="space-y-6 scroll-mt-24"
      >
        <div class="grid sm:grid-cols-[1fr_16rem] gap-3">
          <UInput
            v-model="cari"
            icon="i-lucide-search"
            size="lg"
            placeholder="Cari judul, penulis, atau tahun"
            aria-label="Cari riset"
          />
          <USelect
            v-model="topik"
            :items="daftarTopik"
            size="lg"
            aria-label="Topik riset"
          />
        </div>
        <p
          class="text-sm text-muted"
          aria-live="polite"
        >
          {{ hasil.length }} penelitian
        </p>

        <UEmpty
          v-if="!hasil.length"
          icon="i-lucide-search-x"
          title="Tidak ada penelitian yang cocok"
        />
        <ul
          v-else
          class="divide-y divide-default border-y border-default"
        >
          <li
            v-for="r in tampil"
            :key="r.link"
            class="grid sm:grid-cols-[4rem_1fr] gap-x-6 gap-y-1 py-6"
          >
            <p class="font-bold tabular-nums text-primary sm:text-lg">
              {{ r.tahun }}
            </p>
            <div class="min-w-0">
              <h2 class="font-semibold sm:text-lg text-highlighted text-pretty">
                <NuxtLink
                  :to="r.link"
                  target="_blank"
                  rel="noopener"
                  class="hover:text-primary hover:underline underline-offset-4"
                >{{ r.judul }}</NuxtLink>
              </h2>
              <p class="text-toned mt-1">
                {{ r.penulis }}
              </p>
              <p class="text-sm text-muted mt-1">
                {{ r.dikutip ? `${r.jurnal}, dikutip ${r.dikutip.toLocaleString('id-ID')} kali` : r.jurnal }}
              </p>
              <div class="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3">
                <UBadge
                  color="neutral"
                  variant="subtle"
                  :label="r.topik"
                />
                <ULink
                  :to="linkScholar(r.judul)"
                  target="_blank"
                  class="text-sm underline underline-offset-4"
                >
                  Lihat di Google Scholar
                </ULink>
              </div>
            </div>
          </li>
        </ul>

        <UPagination
          v-if="hasil.length > PER_HALAMAN"
          :page="halaman"
          :total="hasil.length"
          :items-per-page="PER_HALAMAN"
          class="flex justify-center"
          @update:page="pindah"
        />
        <p class="text-sm text-muted">
          Data penelitian dari OpenAlex. Isi dan hak cipta tetap milik penulis dan jurnalnya.
        </p>
      </div>
    </UContainer>
  </div>
</template>
