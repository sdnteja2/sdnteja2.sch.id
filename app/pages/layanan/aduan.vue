<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { z } from 'zod'

const state = reactive<Partial<z.input<typeof skemaAduan>>>({ nama: '', wa: '' })
const form = useTemplateRef('form')
const mengirim = ref(false)
const galat = ref('')
const nomor = ref('')

async function kirim(event: FormSubmitEvent<z.output<typeof skemaAduan>>) {
  mengirim.value = true
  galat.value = ''
  try {
    nomor.value = (await $fetch('/api/layanan/aduan', { method: 'POST', body: event.data })).nomor
    window.scrollTo({ top: 0 })
  } catch (e) {
    const err = e as { data?: { statusMessage?: string, data?: { name: string, message: string }[] } }
    if (err.data?.data) form.value?.setErrors(err.data.data)
    galat.value = err.data?.statusMessage ?? 'Belum terkirim. Periksa koneksi internet lalu coba lagi.'
  } finally {
    mengirim.value = false
  }
}

const title = 'Aduan dan Saran'
const description = 'Sampaikan aduan atau saran ke SD Negeri Teja II. Nama boleh dikosongkan dan identitas pelapor dirahasiakan.'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
defineOgImage('Sekolah', { page: 'Layanan', title, description })
</script>

<template>
  <div class="py-8 sm:py-12">
    <UContainer class="max-w-2xl space-y-8">
      <UBreadcrumb :items="[{ label: 'Home', to: '/' }, { label: 'Layanan', to: '/layanan' }, { label: 'Aduan dan Saran' }]" />

      <UCard v-if="nomor">
        <div
          class="space-y-4"
          role="status"
        >
          <h1 class="text-2xl font-bold text-highlighted">
            Terima kasih, sudah kami terima
          </h1>
          <div>
            <p class="text-sm text-muted">
              Nomor laporan
            </p>
            <p class="text-3xl font-bold text-primary select-all">
              {{ nomor }}
            </p>
          </div>
          <p>Admin sekolah akan membacanya lalu meneruskannya ke Kepala Sekolah. Simpan nomor ini kalau ingin menanyakan kelanjutannya.</p>
          <UButton
            to="/layanan"
            label="Kembali ke Layanan"
            color="neutral"
            variant="subtle"
          />
        </div>
      </UCard>

      <template v-else>
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-highlighted">
            Aduan dan Saran
          </h1>
          <p class="text-muted mt-2">
            Dibaca admin sekolah, lalu diteruskan ke Kepala Sekolah. Identitas Anda dirahasiakan. Kalau aduannya menyangkut admin, sampaikan langsung ke Kepala Sekolah.
          </p>
        </div>

        <UAlert
          color="neutral"
          variant="subtle"
          icon="i-lucide-phone-call"
          title="Ada anak yang sedang dalam bahaya?"
          description="Jangan menunggu balasan formulir. Hubungi polisi di 110 atau layanan kekerasan anak SAPA di 129."
        />

        <UForm
          ref="form"
          :schema="skemaAduan"
          :state="state"
          class="space-y-6"
          @submit="kirim"
        >
          <UFormField
            label="Yang ingin disampaikan"
            name="jenis"
            required
          >
            <URadioGroup
              v-model="state.jenis"
              orientation="horizontal"
              size="lg"
              :items="[...JENIS_ADUAN]"
            />
          </UFormField>
          <UFormField
            label="Saya adalah"
            name="pengirim"
            required
          >
            <USelect
              v-model="state.pengirim"
              :items="[...PENGIRIM_ADUAN]"
              placeholder="Pilih salah satu"
              size="lg"
              class="w-full sm:w-60"
            />
          </UFormField>
          <UFormField
            label="Ceritakan"
            name="isi"
            help="Apa yang terjadi, di mana, dan kapan."
            required
          >
            <UTextarea
              v-model="state.isi"
              :rows="6"
              autoresize
              size="lg"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Nama"
            name="nama"
            hint="Boleh dikosongkan"
          >
            <UInput
              v-model="state.nama"
              size="lg"
              class="w-full"
              autocomplete="name"
            />
          </UFormField>
          <UFormField
            label="Nomor WhatsApp"
            name="wa"
            hint="Boleh dikosongkan"
            help="Isi kalau ingin dihubungi kembali."
          >
            <UInput
              v-model="state.wa"
              type="tel"
              size="lg"
              class="w-full sm:w-60"
              autocomplete="tel"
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
            label="Kirim"
            size="xl"
            :loading="mengirim"
            class="w-full sm:w-auto justify-center"
          />
        </UForm>
      </template>
    </UContainer>
  </div>
</template>
