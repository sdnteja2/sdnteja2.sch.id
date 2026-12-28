<script setup lang="ts">
const { data: page } = await useAsyncData('page-spmb', () => queryCollection('spmb').first())
const { data: status } = useSpmbStatus()

const tahun = computed(() => status.value?.tahun ?? PENGATURAN_BAWAAN.tahun)

const jadwal = computed(() => {
  const s = status.value
  if (!s?.buka || !s.tutup) {
    return {
      judul: 'Jadwal menunggu pengumuman',
      isi: 'Tanggal pra-pendaftaran akan ditampilkan di sini setelah jadwal resmi Kabupaten Majalengka terbit.',
      warna: 'neutral' as const,
      ikon: 'i-lucide-calendar-clock'
    }
  }
  const rentang = `${formatTanggal(s.buka)} sampai ${formatTanggal(s.tutup)}`
  if (s.terbuka) {
    return { judul: 'Pra-pendaftaran dibuka', isi: `Formulir dapat diisi ${rentang}.`, warna: 'success' as const, ikon: 'i-lucide-calendar-check' }
  }
  return tanggalWib() < s.buka
    ? { judul: 'Pra-pendaftaran segera dibuka', isi: `Formulir dapat diisi ${rentang}.`, warna: 'info' as const, ikon: 'i-lucide-calendar-clock' }
    : { judul: 'Pra-pendaftaran sudah ditutup', isi: `Formulir dibuka ${rentang}. Hubungi sekolah bila masih ada pertanyaan.`, warna: 'warning' as const, ikon: 'i-lucide-calendar-x' }
})

const title = 'SPMB SDN Teja II: Penerimaan Murid Baru Kelas 1'
const description = page.value?.description
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
defineOgImage('Sekolah', { page: 'SPMB', title: 'Penerimaan Murid Baru Kelas 1', description })
</script>

<template>
  <div
    v-if="page"
    class="py-8 sm:py-12"
  >
    <UContainer class="space-y-12">
      <div class="space-y-5">
        <UBreadcrumb :items="[{ label: 'Home', to: '/' }, { label: 'SPMB' }]" />
        <div>
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-highlighted text-balance">
            Penerimaan Murid Baru Kelas 1
          </h1>
          <p class="text-muted text-base sm:text-lg mt-2 max-w-2xl">
            SPMB (dulu PPDB) SD Negeri Teja II, tahun ajaran {{ tahun }}.
          </p>
        </div>

        <UAlert
          :color="jadwal.warna"
          :icon="jadwal.ikon"
          :title="jadwal.judul"
          :description="jadwal.isi"
          variant="subtle"
          aria-live="polite"
        />

        <div class="flex flex-wrap gap-3">
          <UButton
            v-if="status?.terbuka"
            to="/spmb/daftar"
            label="Isi Pra-pendaftaran"
            icon="i-lucide-clipboard-pen"
            size="lg"
          />
          <UButton
            to="/data/sekolah#kontak"
            label="Lokasi & Kontak Sekolah"
            icon="i-lucide-map-pin"
            size="lg"
            color="neutral"
            variant="subtle"
          />
        </div>
      </div>

      <section class="space-y-4">
        <h2 class="text-2xl font-bold text-highlighted">
          Alur pendaftaran
        </h2>
        <ol class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <li
            v-for="(langkah, i) in page.alur"
            :key="langkah.title"
          >
            <UCard class="h-full">
              <div class="flex items-center justify-between">
                <UIcon
                  :name="langkah.icon"
                  class="size-6 text-primary"
                />
                <span class="text-sm text-muted">Langkah {{ i + 1 }}</span>
              </div>
              <h3 class="font-semibold text-highlighted mt-3">
                {{ langkah.title }}
              </h3>
              <p class="text-sm text-muted mt-1">
                {{ langkah.desc }}
              </p>
            </UCard>
          </li>
        </ol>
        <p class="text-sm text-muted max-w-3xl">
          {{ page.catatan }}
        </p>
      </section>

      <div class="grid lg:grid-cols-2 gap-8">
        <section class="space-y-4">
          <h2 class="text-2xl font-bold text-highlighted">
            Usia anak pada 1 Juli {{ tahun.slice(0, 4) }}
          </h2>
          <UCard>
            <dl class="divide-y divide-default">
              <div
                v-for="usia in page.syarat_usia"
                :key="usia.label"
                class="py-3 first:pt-0 last:pb-0"
              >
                <dt class="font-semibold text-highlighted">
                  {{ usia.label }}
                </dt>
                <dd class="text-sm text-muted mt-0.5">
                  {{ usia.value }}
                </dd>
              </div>
            </dl>
          </UCard>
        </section>

        <section class="space-y-4">
          <h2 class="text-2xl font-bold text-highlighted">
            Berkas yang dibawa ke sekolah
          </h2>
          <UCard>
            <ul class="space-y-3">
              <li
                v-for="berkas in page.berkas"
                :key="berkas"
                class="flex gap-3 text-sm"
              >
                <UIcon
                  name="i-lucide-file-check"
                  class="size-5 text-primary shrink-0"
                />
                <span>{{ berkas }}</span>
              </li>
            </ul>
          </UCard>
        </section>
      </div>

      <section class="space-y-4">
        <h2 class="text-2xl font-bold text-highlighted">
          Jalur pendaftaran
        </h2>
        <div class="grid sm:grid-cols-3 gap-4">
          <UCard
            v-for="jalur in page.jalur"
            :key="jalur.title"
          >
            <UIcon
              :name="jalur.icon"
              class="size-6 text-primary"
            />
            <h3 class="font-semibold text-highlighted mt-3">
              {{ jalur.title }}
            </h3>
            <p class="text-sm text-muted mt-1">
              {{ jalur.desc }}
            </p>
          </UCard>
        </div>
      </section>

      <section class="space-y-4 max-w-3xl">
        <h2 class="text-2xl font-bold text-highlighted">
          Pertanyaan orang tua
        </h2>
        <UAccordion
          :items="page.faq"
          type="multiple"
          :unmount-on-hide="false"
        />
        <p class="text-sm text-muted">
          Dasar aturan:
          <ULink
            :to="page.sumber.to"
            target="_blank"
            class="underline underline-offset-2"
          >{{ page.sumber.label }}</ULink>.
          Ketentuan daerah mengikuti petunjuk teknis Kabupaten Majalengka tahun berjalan.
        </p>
      </section>
    </UContainer>
  </div>
</template>
