<template>
  <UContainer class="pt-4 sm:pt-6">
    <NuxtLink
      to="/kunjungan"
      class="group flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-4 sm:p-5 transition-colors hover:border-primary/60 focus-visible:outline-3 outline-primary/25"
    >
      <div class="size-12 shrink-0 rounded-xl bg-primary text-inverted flex items-center justify-center shadow-sm">
        <UIcon
          name="i-lucide-box"
          class="size-6"
        />
      </div>

      <div class="flex-1 min-w-0 space-y-0.5">
        <p class="text-xs font-semibold uppercase tracking-wide text-primary">
          Baru • Kunjungan Virtual 3D
        </p>
        <p class="text-base sm:text-lg font-bold text-highlighted leading-snug">
          Jelajahi SDN Teja II dari mana saja
        </p>
        <p class="text-sm text-muted">
          Lihat ruang kelas, lapangan upacara, perpustakaan, dan gerbang sekolah dalam tampilan 3D interaktif.
        </p>
      </div>

      <UButton
        label="Mulai Kunjungan"
        trailing-icon="i-lucide-arrow-right"
        color="primary"
        size="lg"
        class="self-start sm:self-center shrink-0 pointer-events-none group-hover:translate-x-0.5 transition-transform"
        tabindex="-1"
        aria-hidden="true"
      />
    </NuxtLink>
  </UContainer>
</template>
