<script setup lang="ts">
const { terbuka, pesan, menunggu, mood, tanya } = useTeja()
const isian = ref('')
const akhir = useTemplateRef<HTMLElement>('akhir')

const contoh = ['Apa syarat masuk kelas 1?', 'Siapa kepala sekolahnya?', 'Apa saja ekstrakurikulernya?', 'Bagaimana cara mengirim aduan?']

const kirim = () => {
  const teks = isian.value
  isian.value = ''
  tanya(teks)
}

watch(() => [pesan.value.length, pesan.value.at(-1)?.teks.length, menunggu.value], async () => {
  await nextTick()
  akhir.value?.scrollIntoView({ block: 'end' })
})
</script>

<template>
  <USlideover
    v-model:open="terbuka"
    title="Teja"
    description="Asisten SDN Teja II"
    :ui="{ content: 'max-w-md', body: 'flex flex-col', footer: 'flex-col items-stretch gap-2' }"
  >
    <template #actions>
      <UButton
        v-if="pesan.length"
        icon="i-lucide-plus"
        color="neutral"
        variant="ghost"
        aria-label="Mulai percakapan baru"
        class="ms-auto me-8"
        :disabled="menunggu"
        @click="pesan = []"
      />
    </template>

    <template #body>
      <div
        v-if="!pesan.length"
        class="my-auto space-y-6"
      >
        <div class="text-center">
          <TejaMaskot class="w-40 mx-auto" />
          <p class="mt-4 text-muted">
            Halo, saya Teja. Tanya apa saja tentang SDN Teja II.
          </p>
        </div>
        <div class="space-y-1">
          <UButton
            v-for="c in contoh"
            :key="c"
            :label="c"
            color="neutral"
            variant="soft"
            block
            class="justify-start"
            @click="tanya(c)"
          />
        </div>
      </div>

      <div
        v-else
        class="space-y-5"
        role="log"
        aria-live="polite"
        :aria-busy="menunggu"
      >
        <div
          v-for="(p, i) in pesan"
          :key="i"
        >
          <p
            v-if="p.dari === 'orang'"
            class="ms-auto w-fit max-w-[85%] rounded-lg bg-elevated px-3 py-2 whitespace-pre-wrap wrap-anywhere"
          >
            {{ p.teks }}
          </p>
          <div
            v-else
            class="flex items-start gap-3"
          >
            <TejaMaskot
              class="size-9 shrink-0"
              :mood="i === pesan.length - 1 ? mood : 'diam'"
            />
            <div class="min-w-0 space-y-3 pt-1">
              <p
                class="whitespace-pre-line wrap-anywhere"
                :class="{ 'text-error': p.galat }"
              >
                {{ p.teks }}
              </p>
              <div
                v-if="p.sumber?.length"
                class="flex flex-wrap gap-2"
              >
                <UButton
                  v-for="s in p.sumber"
                  :key="s.url"
                  :label="s.judul"
                  :to="s.url"
                  icon="i-lucide-file-text"
                  color="neutral"
                  variant="outline"
                  size="xs"
                  class="max-w-full"
                  :ui="{ label: 'truncate' }"
                  @click="terbuka = false"
                />
              </div>
            </div>
          </div>
        </div>
        <div
          v-if="menunggu && mood === 'berpikir'"
          class="flex items-center gap-3 text-muted"
        >
          <TejaMaskot
            class="size-9 shrink-0"
            mood="berpikir"
          />
          Teja sedang mencari di situs sekolah...
        </div>
        <div ref="akhir" />
      </div>
    </template>

    <template #footer>
      <UChatPrompt
        v-model="isian"
        placeholder="Tulis pertanyaan tentang sekolah"
        :maxlength="TEJA_PANJANG_MAKS"
        variant="subtle"
        @submit="kirim"
      >
        <UChatPromptSubmit
          :disabled="menunggu || !isian.trim()"
          aria-label="Kirim pertanyaan"
        />
      </UChatPrompt>
      <p class="text-xs text-muted">
        Jawaban dibuat AI dari isi situs ini dan bisa keliru. Jangan menulis data pribadi.
      </p>
    </template>
  </USlideover>
</template>
