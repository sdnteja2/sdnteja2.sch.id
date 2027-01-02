<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { z } from 'zod'

const state = reactive<Partial<z.input<typeof skemaNilai>>>({})
const memuat = ref(false)
// Sebelum halaman siap, peramban akan mengirim formulir sendiri dan menaruh isiannya di alamat situs
const siap = ref(false)
onMounted(() => (siap.value = true))
const galat = ref('')
// Hanya di memori: hilang saat halaman ditutup, supaya aman di HP yang dipakai bersama
const murid = ref<NilaiMurid>()
const pilihan = ref(0)
const rapor = computed(() => murid.value?.rapor[pilihan.value])

async function buka(event: FormSubmitEvent<z.output<typeof skemaNilai>>) {
  memuat.value = true
  galat.value = ''
  try {
    murid.value = await $fetch<NilaiMurid>('/api/nilai', { method: 'POST', body: event.data })
    pilihan.value = 0
    window.scrollTo({ top: 0 })
  } catch (e) {
    galat.value = (e as { data?: { statusMessage?: string } }).data?.statusMessage ?? 'Belum bisa dibuka. Periksa koneksi internet lalu coba lagi.'
  } finally {
    memuat.value = false
  }
}

function tutup() {
  murid.value = undefined
  state.nisn = undefined
  state.lahir = undefined
}

const medali = useTemplateRef<{ $el: SVGSVGElement }>('medali')
const membuat = ref(false)
// Menu bagikan bawaan HP (WhatsApp, TikTok); di komputer umumnya tidak ada, jadi tombolnya disembunyikan
const bisaBagikan = ref(false)
onMounted(() => (bisaBagikan.value = !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })))
const toast = useToast()

async function simpanGambar(bagikan: boolean) {
  if (!murid.value || !rapor.value) return
  membuat.value = true
  try {
    const file = await gambarNilai(murid.value.nama, rapor.value, medali.value?.$el)
    if (bagikan) return await navigator.share({ files: [file] })
    const url = URL.createObjectURL(file)
    Object.assign(document.createElement('a'), { href: url, download: file.name }).click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  } catch (e) {
    // AbortError: menu bagikan ditutup tanpa memilih aplikasi
    if ((e as Error).name !== 'AbortError') toast.add({ title: 'Gambar belum bisa dibuat', description: 'Coba sekali lagi, atau ambil tangkapan layar.', color: 'error' })
  } finally {
    membuat.value = false
  }
}

const title = 'Nilai Rapor'
const description = 'Lihat nilai rapor murid SD Negeri Teja II dengan NISN dan tanggal lahir.'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
defineOgImage('Sekolah', { page: 'Layanan', title, description })
</script>

<template>
  <div class="py-8 sm:py-12">
    <UContainer class="max-w-2xl space-y-8">
      <UBreadcrumb
        class="print:hidden"
        :items="[{ label: 'Home', to: '/' }, { label: 'Layanan', to: '/layanan' }, { label: 'Nilai Rapor' }]"
      />

      <div
        v-if="murid && rapor"
        class="space-y-6"
      >
        <div
          class="flex items-center justify-between gap-4"
          role="status"
        >
          <div>
            <p class="text-muted">
              Nilai Rapor, SD Negeri Teja II
            </p>
            <h1 class="text-3xl font-bold tracking-tight text-highlighted">
              {{ murid.nama }}
            </h1>
            <p class="mt-1">
              {{ rapor.kelas }}, semester {{ rapor.semester }}
            </p>
            <p
              v-if="rapor.peringkat"
              class="mt-3 text-lg font-bold text-highlighted"
            >
              Peringkat {{ rapor.peringkat }} dari {{ rapor.siswa }} murid
            </p>
          </div>
          <MedaliJuara
            v-if="rapor.peringkat"
            ref="medali"
            :peringkat="`Juara ${rapor.peringkat}`"
            class="w-20 sm:w-28 shrink-0"
          />
        </div>

        <UFormField
          v-if="murid.rapor.length > 1"
          label="Semester"
          class="print:hidden"
        >
          <USelect
            v-model="pilihan"
            size="lg"
            class="w-full sm:w-60"
            :items="murid.rapor.map((r, value) => ({ label: r.semester, value }))"
          />
        </UFormField>

        <table class="w-full border-y border-default">
          <thead>
            <tr class="text-left text-sm text-muted">
              <th
                scope="col"
                class="py-3 font-medium"
              >
                Mata pelajaran
              </th>
              <th
                scope="col"
                class="py-3 font-medium text-right"
              >
                Nilai
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-default border-t border-default">
            <tr
              v-for="m in rapor.mapel"
              :key="m.nama"
            >
              <th
                scope="row"
                class="py-3 pr-4 text-left font-normal text-default"
              >
                {{ m.nama }}
              </th>
              <td class="py-3 text-right text-xl font-bold tabular-nums text-highlighted">
                {{ m.nilai }}
              </td>
            </tr>
          </tbody>
        </table>

        <p class="text-sm text-muted">
          Halaman ini hanya menampilkan angka dan bukan pengganti rapor resmi bertanda tangan. Kalau ada nilai yang keliru, hubungi guru kelas.
        </p>

        <div class="flex flex-wrap gap-3 print:hidden">
          <UButton
            label="Unduh gambar"
            icon="i-lucide-image-down"
            size="lg"
            :loading="membuat"
            @click="simpanGambar(false)"
          />
          <UButton
            v-if="bisaBagikan"
            label="Bagikan"
            icon="i-lucide-share-2"
            size="lg"
            color="neutral"
            variant="subtle"
            :disabled="membuat"
            @click="simpanGambar(true)"
          />
          <UButton
            label="Selesai"
            size="lg"
            color="neutral"
            variant="subtle"
            @click="tutup"
          />
        </div>
      </div>

      <template v-else>
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-highlighted">
            Nilai Rapor
          </h1>
          <p class="text-muted mt-2">
            Setiap murid hanya bisa membuka nilainya sendiri.
          </p>
        </div>

        <UForm
          :schema="skemaNilai"
          :state="state"
          :disabled="!siap"
          class="space-y-6"
          @submit="buka"
        >
          <UFormField
            label="NISN"
            name="nisn"
            help="10 angka, tertulis di rapor. Kalau lupa, tanyakan kepada guru kelas."
            required
          >
            <UInput
              v-model="state.nisn"
              size="xl"
              class="w-full sm:w-72"
              autocomplete="off"
              inputmode="numeric"
              maxlength="10"
            />
          </UFormField>
          <UFormField
            label="Tanggal lahir"
            name="lahir"
            required
          >
            <UInput
              v-model="state.lahir"
              type="date"
              size="xl"
              class="w-full sm:w-72"
              autocomplete="off"
            />
          </UFormField>

          <UAlert
            v-if="galat"
            color="error"
            variant="subtle"
            icon="i-lucide-circle-alert"
            :title="galat"
            role="alert"
          />

          <UButton
            type="submit"
            label="Lihat nilai"
            size="xl"
            :loading="memuat"
            class="w-full sm:w-auto justify-center"
          />
        </UForm>
      </template>
    </UContainer>
  </div>
</template>
