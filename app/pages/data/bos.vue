<script setup lang="ts">
interface TahunBos {
  tahun: string
  pagu: number
  bulan: { bulan: string, terima: number, barang: number, mesin: number, aset: number, saldo: number }[]
}

const { data: page } = await useAsyncData('page-data-bos', () =>
  queryCollection('bos').first()
)

// Yang berlaku adalah lembar DANA BOS (lewat D1). Isi Nuxt Content hanya untuk HTML awal dan cadangan.
const { data: dariSpreadsheet } = useSimpanan<TahunBos[]>('/api/situs/bos')

const daftar = computed<TahunBos[]>(() => dariSpreadsheet.value?.length ? dariSpreadsheet.value : page.value?.tahun ?? [])
const dipilih = ref<string>()
const bos = computed(() => daftar.value.find(t => t.tahun === dipilih.value) ?? daftar.value[0] ?? { tahun: '', pagu: 0, bulan: [] })

const jumlah = (k: 'terima' | 'barang' | 'mesin' | 'aset') => bos.value.bulan.reduce((total, b) => total + b[k], 0)
const terpakai = computed(() => jumlah('barang') + jumlah('mesin') + jumlah('aset'))
const akhir = computed(() => bos.value.bulan.at(-1))
// Bulan tanpa penerimaan dan belanja tidak perlu ditampilkan
const bulanAktif = computed(() => bos.value.bulan.filter(b => b.terima || b.barang || b.mesin || b.aset))

const ringkasan = computed(() => [
  { label: 'Pagu setahun', nilai: bos.value.pagu, ket: `Tahun anggaran ${bos.value.tahun}` },
  { label: 'Sudah diterima', nilai: jumlah('terima'), ket: 'Masuk ke rekening sekolah' },
  { label: 'Sudah dipakai', nilai: terpakai.value, ket: 'Semua belanja sekolah' },
  { label: 'Sisa saldo', nilai: akhir.value?.saldo ?? 0, ket: akhir.value ? `Akhir ${akhir.value.bulan} ${bos.value.tahun}` : '' }
])
const penggunaan = computed(() => [
  { nama: 'Barang dan Jasa', ket: 'Alat tulis, kegiatan murid, listrik dan internet, perawatan gedung, serta jasa.', nilai: jumlah('barang') },
  { nama: 'Peralatan dan Mesin', ket: 'Peralatan yang menjadi aset sekolah, misalnya komputer, meja, dan kursi.', nilai: jumlah('mesin') },
  { nama: 'Aset Tetap Lainnya', ket: 'Terutama buku pelajaran dan buku perpustakaan.', nilai: jumlah('aset') }
].map(p => ({ ...p, persen: terpakai.value ? Math.round(p.nilai / terpakai.value * 1000) / 10 : 0 })))

const formatRupiah = (val: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(val)
}

useSeoMeta({
  title: 'Transparansi Anggaran BOS',
  description:
    'Laporan transparansi alokasi, penerimaan, dan penggunaan dana Bantuan Operasional Satuan Pendidikan (BOSP) SD Negeri Teja II.',
  ogTitle: 'Transparansi Anggaran BOS | SDN Teja II',
  ogDescription:
    'Laporan transparansi alokasi, penerimaan, dan penggunaan dana Bantuan Operasional Satuan Pendidikan (BOSP) SD Negeri Teja II.'
})

defineOgImage('Sekolah', {
  page: 'Anggaran BOS',
  title: 'Transparansi Anggaran Dana BOS',
  description: 'Dana BOS Reguler yang diterima dan dipakai SD Negeri Teja II Rajagaluh Majalengka.'
})
</script>

<template>
  <div class="py-8 sm:py-12">
    <UContainer class="space-y-12">
      <div class="space-y-3">
        <div class="flex items-center gap-2 text-sm text-muted">
          <NuxtLink
            to="/"
            class="hover:text-highlighted transition-colors"
          >Home</NuxtLink>
          <span>/</span>
          <NuxtLink
            to="/data"
            class="hover:text-highlighted transition-colors"
          >Data</NuxtLink>
          <span>/</span>
          <span class="text-highlighted font-medium">Anggaran BOS</span>
        </div>

        <div class="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-highlighted">
              {{ page?.title }}
            </h1>
            <p class="text-muted text-base sm:text-lg mt-1 max-w-2xl">
              {{ page?.description }}
            </p>
          </div>
          <USelect
            :model-value="bos.tahun"
            :items="daftar.map(t => ({ label: `Tahun ${t.tahun}`, value: t.tahun }))"
            icon="i-lucide-calendar"
            size="lg"
            aria-label="Tahun anggaran"
            class="w-44 shrink-0"
            @update:model-value="dipilih = $event"
          />
        </div>
      </div>

      <dl class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6 border-y border-default py-6">
        <div
          v-for="r in ringkasan"
          :key="r.label"
        >
          <dt class="text-sm text-muted">
            {{ r.label }}
          </dt>
          <dd class="mt-1 text-2xl font-bold tabular-nums text-highlighted">
            {{ formatRupiah(r.nilai) }}
          </dd>
          <dd class="mt-1 text-sm text-muted">
            {{ r.ket }}
          </dd>
        </div>
      </dl>

      <section class="space-y-6">
        <h2 class="text-2xl font-bold text-highlighted">
          Dana dipakai untuk apa
        </h2>
        <ul class="space-y-6">
          <li
            v-for="p in penggunaan"
            :key="p.nama"
            class="space-y-2"
          >
            <div class="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 class="font-bold text-highlighted">
                {{ p.nama }}
              </h3>
              <p class="tabular-nums">
                <span class="font-bold text-highlighted">{{ formatRupiah(p.nilai) }}</span>
                <span class="text-muted"> ({{ p.persen.toLocaleString('id-ID') }}%)</span>
              </p>
            </div>
            <UProgress
              :model-value="p.persen"
              :aria-label="p.nama"
            />
            <p class="text-sm text-muted">
              {{ p.ket }}
            </p>
          </li>
        </ul>
      </section>

      <section class="space-y-4">
        <h2 class="text-2xl font-bold text-highlighted">
          Rincian per bulan
        </h2>
        <div
          class="overflow-x-auto"
          tabindex="0"
          role="region"
          aria-label="Tabel rincian per bulan"
        >
          <table class="w-full min-w-3xl border-y border-default text-sm">
            <thead>
              <tr class="text-muted">
                <th
                  v-for="(k, i) in ['Bulan', 'Penerimaan', 'Barang dan Jasa', 'Peralatan dan Mesin', 'Aset Tetap Lainnya', 'Saldo akhir']"
                  :key="k"
                  scope="col"
                  class="py-3 font-medium"
                  :class="i ? 'pl-4 text-right' : 'text-left'"
                >
                  {{ k }}
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-default border-t border-default">
              <tr
                v-for="b in bulanAktif"
                :key="b.bulan"
              >
                <th
                  scope="row"
                  class="py-3 text-left font-medium text-highlighted"
                >
                  {{ b.bulan }}
                </th>
                <td
                  v-for="(v, i) in [b.terima, b.barang, b.mesin, b.aset, b.saldo]"
                  :key="i"
                  class="py-3 pl-4 text-right tabular-nums"
                >
                  {{ v || i === 4 ? v.toLocaleString('id-ID') : '-' }}
                </td>
              </tr>
            </tbody>
            <tfoot class="border-t border-default font-bold text-highlighted">
              <tr>
                <th
                  scope="row"
                  class="py-3 text-left"
                >
                  Jumlah
                </th>
                <td
                  v-for="k in (['terima', 'barang', 'mesin', 'aset'] as const)"
                  :key="k"
                  class="py-3 pl-4 text-right tabular-nums"
                >
                  {{ jumlah(k).toLocaleString('id-ID') }}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
        <p class="text-sm text-muted">
          Angka dalam rupiah. Bulan tanpa penerimaan dan belanja tidak ditampilkan.
        </p>
      </section>

      <!-- 5 Prinsip Pengelolaan BOS -->
      <div class="space-y-4">
        <div>
          <h2 class="text-xl font-bold text-highlighted flex items-center gap-2">
            <UIcon
              name="i-lucide-shield-check"
              class="size-5 text-primary"
            />
            Prinsip Pengelolaan Dana BOSP
          </h2>
          <p class="text-sm text-muted mt-0.5">
            Pedoman integritas tata kelola anggaran pendidikan di SD Negeri Teja II.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <UCard
            v-for="(p, idx) in page?.principles"
            :key="idx"
            variant="subtle"
            class="text-center hover:ring-primary/40 transition-all"
          >
            <div class="space-y-2 flex flex-col items-center">
              <div class="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <UIcon
                  :name="p.icon"
                  class="size-5"
                />
              </div>
              <h4 class="font-bold text-sm text-highlighted">
                {{ p.title }}
              </h4>
              <p class="text-xs text-muted leading-relaxed">
                {{ p.desc }}
              </p>
            </div>
          </UCard>
        </div>
      </div>

      <!-- Notice Keterbukaan & Regulasi -->
      <UCard
        variant="subtle"
        class="border-dashed"
      >
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="flex items-center gap-2 text-sm font-semibold text-highlighted">
              <UIcon
                name="i-lucide-info"
                class="size-4 text-primary"
              />
              Keterbukaan Informasi Publik & Pengaduan
            </div>
            <p class="text-xs text-muted max-w-3xl leading-relaxed">
              Pengelolaan dana BOSP SD Negeri Teja II diawasi oleh Komite Sekolah, Dinas Pendidikan Kabupaten Majalengka, dan Inspektorat Daerah. Jika terdapat pertanyaan atau masukan, masyarakat dapat menyampaikan secara langsung melalui komite atau kontak resmi sekolah.
            </p>
          </div>
          <UButton
            to="/data/sekolah#kontak"
            label="Hubungi Sekolah"
            color="neutral"
            variant="subtle"
            size="sm"
            class="shrink-0"
          />
        </div>
      </UCard>
    </UContainer>
  </div>
</template>
