<script setup lang="ts">
const { data: terbaru, status, refresh } = useFetch<Prestasi[]>('/api/prestasi', { server: false, lazy: true })

// Simpanan di peramban pengunjung tampil seketika; jawaban server selalu menggantikannya
const KUNCI = 'sdnteja2-prestasi'
const UMUR = 7 * 24 * 60 * 60 * 1000
const simpanan = ref<Prestasi[]>()
const data = computed(() => terbaru.value ?? simpanan.value)

onMounted(() => {
  try {
    const { waktu, isi } = JSON.parse(localStorage.getItem(KUNCI) ?? '{}')
    if (Array.isArray(isi) && Date.now() - waktu < UMUR) simpanan.value = isi
  } catch { /* simpanan rusak atau diblokir: tunggu server */ }
})
watch(terbaru, (isi) => {
  if (!isi || import.meta.server) return
  try {
    localStorage.setItem(KUNCI, JSON.stringify({ waktu: Date.now(), isi }))
  } catch { /* penyimpanan penuh atau diblokir */ }
}, { immediate: true })

const perTahun = computed(() => {
  const tahun = new Map<number, Prestasi[]>()
  for (const p of data.value ?? []) tahun.set(p.tahun, [...(tahun.get(p.tahun) ?? []), p])
  return [...tahun].sort((a, b) => b[0] - a[0])
})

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
        v-if="status === 'error' && !data"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Data prestasi belum bisa dimuat"
        :actions="[{ label: 'Coba Lagi', onClick: () => refresh() }]"
      />
      <div
        v-else-if="!data"
        aria-busy="true"
        class="space-y-4"
      >
        <USkeleton
          v-for="i in 2"
          :key="i"
          class="h-36"
        />
      </div>
      <UEmpty
        v-else-if="!data.length"
        icon="i-lucide-trophy"
        title="Belum ada prestasi yang ditampilkan"
      />
      <div v-else>
        <section
          v-for="[tahun, daftar] in perTahun"
          :key="tahun"
          class="border-t-2 border-inverted grid lg:grid-cols-[10rem_1fr]"
        >
          <h2 class="text-3xl font-bold tabular-nums text-highlighted pt-6">
            {{ tahun }}
          </h2>
          <ul class="divide-y divide-default">
            <li
              v-for="p in daftar"
              :key="`${p.lomba}-${p.peringkat}-${p.peserta}`"
              class="grid grid-cols-[4.5rem_1fr] sm:grid-cols-[5.5rem_1fr] md:grid-cols-[5.5rem_1fr_1.2fr] gap-x-5 sm:gap-x-7 gap-y-5 py-8"
            >
              <MedaliJuara :peringkat="p.peringkat" />
              <div class="self-center">
                <h3 class="text-xl sm:text-2xl font-bold text-highlighted text-balance">
                  {{ p.peringkat }} Lomba {{ p.lomba }}
                </h3>
                <p class="text-toned mt-1.5">
                  {{ [p.tingkat && `Tingkat ${p.tingkat}`, p.bidang, p.jenis].filter(Boolean).join(', ') }}
                </p>
                <p
                  v-if="p.penyelenggara"
                  class="text-sm text-muted mt-1"
                >
                  Diselenggarakan oleh {{ p.penyelenggara }}
                </p>
              </div>
              <div
                v-if="p.peserta || p.foto.startsWith('https://')"
                class="col-start-2 md:col-start-3 self-center space-y-4"
              >
                <img
                  v-if="p.foto.startsWith('https://')"
                  :src="p.foto"
                  :alt="`Foto ${p.peringkat} lomba ${p.lomba}`"
                  loading="lazy"
                  class="w-full aspect-video object-cover rounded-md"
                >
                <ul
                  v-if="p.peserta"
                  aria-label="Peserta"
                  :class="{ 'sm:grid-cols-2': p.peserta.includes(',') }"
                  class="grid gap-x-8 gap-y-2 font-medium"
                >
                  <li
                    v-for="nama in daftarPeserta(p.peserta)"
                    :key="nama"
                  >
                    {{ nama }}
                  </li>
                </ul>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </UContainer>
  </div>
</template>
