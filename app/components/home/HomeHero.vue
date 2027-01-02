<script setup lang="ts">
import type { ButtonProps } from '@nuxt/ui'

interface HighlightItem {
  icon: string
  title: string
  description: string
}

interface HeroData {
  headline?: string
  title?: string
  title_highlight?: string
  description?: string
  links?: ButtonProps[]
  highlights?: HighlightItem[]
}

const props = defineProps<{
  data?: HeroData
}>()

const defaultLinks: ButtonProps[] = [
  {
    label: 'Jelajahi Profil',
    to: '#profil',
    icon: 'i-lucide-school',
    size: 'lg',
    color: 'neutral',
    variant: 'subtle'
  }
]

// Ajakan mendaftar hanya muncul selama formulir SPMB dibuka
const { data: spmb } = useSpmbStatus()
const links = computed<ButtonProps[]>(() => [
  ...(spmb.value?.terbuka
    ? [{ label: 'Daftar Murid Baru', to: '/spmb', icon: 'i-lucide-user-plus', size: 'lg', color: 'primary' } satisfies ButtonProps]
    : []),
  ...(props.data?.links?.length ? props.data.links : defaultLinks)
])

const { terbuka, mood, tanya } = useJadu()
const isian = ref('')
const kirim = () => {
  terbuka.value = true
  tanya(isian.value)
  isian.value = ''
}

const defaultHighlights: HighlightItem[] = [
  {
    icon: 'i-lucide-badge-check',
    title: 'NPSN Resmi: 20246133',
    description: 'Kemendikbudristek RI'
  },
  {
    icon: 'i-lucide-book-open',
    title: 'Kurikulum Merdeka',
    description: 'Pendidikan Karakter & Literasi'
  },
  {
    icon: 'i-lucide-heart-handshake',
    title: 'Sekolah Ramah Anak',
    description: 'Lingkungan Inklusif & Nyaman'
  },
  {
    icon: 'i-lucide-map-pin',
    title: 'Rajagaluh, Majalengka',
    description: 'Jl. Desa Teja, Jawa Barat'
  }
]
</script>

<template>
  <div class="relative">
    <UPageHero
      orientation="horizontal"
      :links="links"
      :ui="{
        container: '!pt-3 !pb-8 sm:!pt-6 sm:!pb-12 lg:!pt-8 lg:!pb-14 gap-8 lg:gap-12 items-center',
        title: 'text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-highlighted leading-tight',
        description: 'text-base sm:text-lg text-muted mt-4 leading-relaxed',
        links: 'mt-6 flex flex-wrap gap-4'
      }"
    >
      <!-- Headline: Identitas Resmi Sekolah -->
      <template #headline>
        <div class="inline-flex items-center gap-2 rounded-full border border-default/70 bg-muted/40 px-3.5 py-1 text-xs font-semibold text-highlighted mb-3">
          <span class="inline-block size-2 rounded-full bg-primary" />
          <span>{{ props.data?.headline || 'Portal Resmi • SD Negeri Teja II Rajagaluh' }}</span>
        </div>
      </template>

      <!-- Title: Tegas, Ceria & Menginspirasi -->
      <template #title>
        <span>{{ props.data?.title || 'Membentuk Generasi' }}</span>
        <span
          v-if="props.data?.title_highlight"
          class="text-primary block mt-1"
        >
          {{ props.data.title_highlight }}
        </span>
      </template>

      <!-- Description: Nyata dan Membumi -->
      <template #description>
        {{ props.data?.description || 'Selamat datang di website resmi SD Negeri Teja II. Kami berkomitmen menghadirkan ekosistem pendidikan dasar yang ramah anak, berakar pada budi pekerti luhur, serta mendorong setiap siswa berkembang dengan gembira dan berprestasi.' }}
      </template>

      <!-- Jadu menyapa; pertanyaan di sini langsung membuka percakapannya -->
      <template #default>
        <div class="w-full max-w-md mx-auto max-lg:order-first">
          <div class="relative mx-auto w-40 sm:w-56 lg:w-80">
            <div class="absolute inset-x-[18%] bottom-[4%] h-[7%] rounded-[50%] bg-black/10 dark:bg-black/40" />
            <JaduMaskot
              :mood="mood"
              class="relative w-full cursor-pointer"
            />
          </div>
          <p class="mt-4 text-center text-lg font-semibold text-highlighted">
            Halo, aku Jadu! Mau tanya apa?
          </p>
          <form
            class="mt-3 flex gap-2"
            @submit.prevent="kirim"
          >
            <UInput
              v-model="isian"
              size="xl"
              variant="outline"
              maxlength="500"
              autocomplete="off"
              placeholder="Apa syarat masuk kelas 1?"
              aria-label="Tanya Jadu tentang SDN Teja II"
              class="flex-1"
            />
            <UButton
              type="submit"
              size="xl"
              icon="i-lucide-send"
              aria-label="Tanya"
            />
          </form>
        </div>
      </template>

      <!-- Bottom Slot: Highlight NPSN, Kurikulum & Identitas Riil Sekolah -->
      <template #bottom>
        <div class="w-full mt-4 sm:mt-6 pt-6 sm:pt-8 border-t border-default/60">
          <UMarquee
            pause-on-hover
            :repeat="4"
            :ui="{ root: '[--gap:--spacing(4)] [--duration:28s]', content: 'py-1' }"
          >
            <div
              v-for="(item, idx) in (props.data?.highlights?.length ? props.data.highlights : defaultHighlights)"
              :key="idx"
              class="flex items-center gap-3 p-3.5 rounded-2xl bg-muted/30 border border-default/50 transition-colors hover:bg-muted/50 w-64 sm:w-72 shrink-0"
            >
              <div class="size-10 shrink-0 rounded-xl bg-muted border border-default/60 flex items-center justify-center text-primary">
                <UIcon
                  :name="item.icon"
                  class="size-5"
                />
              </div>
              <div class="min-w-0">
                <div class="text-xs font-bold text-highlighted truncate">
                  {{ item.title }}
                </div>
                <div class="text-[11px] text-muted truncate">
                  {{ item.description }}
                </div>
              </div>
            </div>
          </UMarquee>
        </div>
      </template>
    </UPageHero>
  </div>
</template>
