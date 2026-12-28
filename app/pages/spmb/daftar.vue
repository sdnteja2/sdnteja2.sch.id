<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { z } from 'zod'

const { data: status, pending } = useSpmbStatus()

const state = reactive<Partial<z.input<typeof skemaPendaftaran>>>({ asalTk: '', setuju: undefined })
const form = useTemplateRef('form')
const mengirim = ref(false)
const galat = ref('')
const bukti = ref<{ nomor: string, nama: string, tahun: string } | null>(null)

const umur = computed(() => {
  if (!state.tanggalLahir || !isTanggal(state.tanggalLahir) || !status.value) return null
  const u = umurPada1Juli(state.tanggalLahir, status.value.tahun)
  if (u.totalBulan < 0) return null
  const teks = `Usia pada 1 Juli ${status.value.tahun.slice(0, 4)}: ${u.tahun} tahun ${u.bulan} bulan.`
  if (u.totalBulan >= 84) return `${teks} Termasuk usia yang diprioritaskan.`
  if (u.totalBulan >= 72) return `${teks} Boleh mendaftar.`
  if (u.totalBulan >= 66) return `${teks} Perlu rekomendasi psikolog, tanyakan ke panitia.`
  return `${teks} Belum memenuhi usia masuk SD, tanyakan ke panitia.`
})

async function kirim(event: FormSubmitEvent<z.output<typeof skemaPendaftaran>>) {
  mengirim.value = true
  galat.value = ''
  try {
    bukti.value = await $fetch('/api/spmb/daftar', { method: 'POST', body: event.data })
    window.scrollTo({ top: 0 })
  } catch (e) {
    const err = e as { data?: { statusMessage?: string, data?: { name: string, message: string }[] } }
    if (err.data?.data) form.value?.setErrors(err.data.data)
    galat.value = err.data?.statusMessage ?? 'Data belum terkirim. Periksa koneksi internet lalu coba lagi.'
  } finally {
    mengirim.value = false
  }
}

const cetak = () => window.print()

useSeoMeta({
  title: 'Pra-pendaftaran Murid Baru',
  description: 'Formulir pra-pendaftaran calon murid kelas 1 SD Negeri Teja II.'
})
defineOgImage('Sekolah', { page: 'SPMB', title: 'Pra-pendaftaran Murid Baru', description: 'Formulir calon murid kelas 1 SD Negeri Teja II.' })
</script>

<template>
  <div class="py-8 sm:py-12">
    <UContainer class="max-w-2xl space-y-8">
      <UBreadcrumb
        class="print:hidden"
        :items="[{ label: 'Home', to: '/' }, { label: 'SPMB', to: '/spmb' }, { label: 'Pra-pendaftaran' }]"
      />

      <UCard v-if="bukti">
        <div class="space-y-5">
          <div>
            <h1 class="text-2xl font-bold text-highlighted">
              Data {{ bukti.nama }} sudah terkirim
            </h1>
            <p class="text-muted mt-1">
              Pra-pendaftaran SD Negeri Teja II, tahun ajaran {{ bukti.tahun }}
            </p>
          </div>
          <div>
            <p class="text-sm text-muted">
              Nomor pendaftaran
            </p>
            <p class="text-3xl font-bold text-primary select-all">
              {{ bukti.nomor }}
            </p>
          </div>
          <p>
            Simpan nomor ini. Bawa ke sekolah bersama akta kelahiran dan kartu keluarga. Penerimaan murid tetap mengikuti SPMB resmi Kabupaten Majalengka.
          </p>
          <div class="flex flex-wrap gap-3 print:hidden">
            <UButton
              label="Cetak atau Simpan PDF"
              icon="i-lucide-printer"
              @click="cetak"
            />
            <UButton
              to="/spmb"
              label="Kembali ke Info SPMB"
              color="neutral"
              variant="subtle"
            />
          </div>
        </div>
      </UCard>

      <template v-else>
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-highlighted">
            Pra-pendaftaran Murid Baru
          </h1>
          <p class="text-muted mt-2">
            Untuk calon murid kelas 1 SD Negeri Teja II{{ status ? `, tahun ajaran ${status.tahun}` : '' }}. Isi satu formulir untuk satu anak.
          </p>
        </div>

        <USkeleton
          v-if="pending || !status"
          class="h-64 w-full"
        />

        <UAlert
          v-else-if="!status.terbuka"
          color="neutral"
          variant="subtle"
          icon="i-lucide-calendar-clock"
          title="Formulir belum bisa diisi"
          description="Jadwal pra-pendaftaran ditampilkan di halaman info SPMB."
          :actions="[{ label: 'Lihat Info SPMB', to: '/spmb' }]"
        />

        <UForm
          v-else
          ref="form"
          :schema="skemaPendaftaran"
          :state="state"
          class="space-y-8"
          @submit="kirim"
        >
          <fieldset class="space-y-5">
            <legend class="text-lg font-semibold text-highlighted mb-4">
              Data anak
            </legend>
            <UFormField
              label="Nama lengkap sesuai akta"
              name="nama"
              required
            >
              <UInput
                v-model="state.nama"
                size="lg"
                class="w-full"
                autocomplete="off"
              />
            </UFormField>
            <UFormField
              label="Jenis kelamin"
              name="jenisKelamin"
              required
            >
              <URadioGroup
                v-model="state.jenisKelamin"
                orientation="horizontal"
                size="lg"
                :items="[{ label: 'Laki-laki', value: 'L' }, { label: 'Perempuan', value: 'P' }]"
              />
            </UFormField>
            <UFormField
              label="Tanggal lahir"
              name="tanggalLahir"
              :help="umur ?? undefined"
              required
            >
              <UInput
                v-model="state.tanggalLahir"
                type="date"
                size="lg"
                class="w-full sm:w-60"
              />
            </UFormField>
            <UFormField
              label="Jalur pendaftaran"
              name="jalur"
              help="Belum yakin? Pilih Domisili, panitia akan membantu memastikan."
              required
            >
              <USelect
                v-model="state.jalur"
                :items="[...JALUR_SPMB]"
                placeholder="Pilih jalur"
                size="lg"
                class="w-full sm:w-60"
              />
            </UFormField>
            <UFormField
              label="Asal TK/RA/PAUD"
              name="asalTk"
              hint="Boleh dikosongkan"
            >
              <UInput
                v-model="state.asalTk"
                size="lg"
                class="w-full"
              />
            </UFormField>
          </fieldset>

          <fieldset class="space-y-5">
            <legend class="text-lg font-semibold text-highlighted mb-4">
              Orang tua atau wali
            </legend>
            <UFormField
              label="Nama lengkap"
              name="namaWali"
              required
            >
              <UInput
                v-model="state.namaWali"
                size="lg"
                class="w-full"
                autocomplete="name"
              />
            </UFormField>
            <UFormField
              label="Hubungan dengan anak"
              name="hubungan"
              required
            >
              <URadioGroup
                v-model="state.hubungan"
                orientation="horizontal"
                size="lg"
                :items="[...HUBUNGAN_WALI]"
              />
            </UFormField>
            <UFormField
              label="Nomor WhatsApp"
              name="wa"
              help="Contoh: 081234567890"
              required
            >
              <UInput
                v-model="state.wa"
                type="tel"
                size="lg"
                class="w-full sm:w-60"
                autocomplete="tel"
              />
            </UFormField>
            <UFormField
              label="Alamat tempat tinggal"
              name="alamat"
              help="Blok atau dusun, RT/RW, dan desa"
              required
            >
              <UTextarea
                v-model="state.alamat"
                size="lg"
                class="w-full"
                autocomplete="street-address"
              />
            </UFormField>
          </fieldset>

          <UFormField name="setuju">
            <UCheckbox
              v-model="state.setuju"
              label="Saya orang tua/wali anak ini dan menyetujui data di atas dipakai sekolah untuk keperluan SPMB."
              description="Data disimpan di Google Spreadsheet sekolah dan hanya dibuka panitia SPMB. Untuk memperbaiki atau menghapusnya, hubungi sekolah."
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
            label="Kirim Pra-pendaftaran"
            size="xl"
            :loading="mengirim"
            class="w-full sm:w-auto justify-center"
          />
        </UForm>
      </template>
    </UContainer>
  </div>
</template>
