<script setup lang="ts">
import { KUNJUNGAN_MINIMAP, kunjunganInfoPoints, kunjunganMinimapPercent } from '~/utils/kunjungan'

const props = defineProps<{
  /** Posisi pengunjung (Three.js x = timur, z = selatan) dan arah pandang (0 = utara). */
  pose: { x: number, z: number, yaw: number }
}>()

const marker = computed(() => {
  const { left, top } = kunjunganMinimapPercent(props.pose.x, props.pose.z)
  // yaw positif = menoleh ke kiri (berlawanan jarum jam), CSS rotate positif = searah jarum jam
  return { left: `${left}%`, top: `${top}%`, transform: `translate(-50%, -50%) rotate(${-props.pose.yaw}rad)` }
})

const infoDots = kunjunganInfoPoints.map((point) => {
  const { left, top } = kunjunganMinimapPercent(point.position[0], point.position[1])
  return { title: point.title, left: `${left}%`, top: `${top}%` }
})
</script>

<template>
  <figure
    class="relative w-20 sm:w-28 aspect-1/2 rounded-lg overflow-hidden ring-2 ring-default shadow-md bg-default select-none"
    aria-label="Peta mini posisi Anda"
  >
    <img
      :src="KUNJUNGAN_MINIMAP.url"
      alt="Peta mini SDN Teja II (utara di atas)"
      class="absolute inset-0 size-full object-cover"
      draggable="false"
    >
    <span
      v-for="dot in infoDots"
      :key="dot.title"
      :title="dot.title"
      class="absolute size-2 -ml-1 -mt-1 rounded-full bg-info ring-1 ring-white"
      :style="{ left: dot.left, top: dot.top }"
    />
    <span
      class="absolute block"
      :style="marker"
    >
      <UIcon
        name="i-lucide-navigation-2"
        class="block size-4 text-primary drop-shadow"
      />
    </span>
    <figcaption class="absolute top-0.5 right-1 text-[9px] font-bold text-highlighted/80">
      U
    </figcaption>
  </figure>
</template>
