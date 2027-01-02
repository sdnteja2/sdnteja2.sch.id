<script setup lang="ts">
// Warna medali mengikuti peringkat: emas, perak, perunggu. Juara harapan dan gelar lain memakai abu-abu.
const props = defineProps<{ peringkat: string }>()

const juara = computed(() => Number(props.peringkat.match(/^juara\s+(\d+)$/i)?.[1]))
const angka = computed(() => props.peringkat.match(/\d+/)?.[0] ?? '★')
const warna = computed(() => [['#f2c14e', '#b07a12'], ['#d3d9e1', '#7c8796'], ['#dc9a68', '#8f5228']][juara.value - 1] ?? ['#e7e5e4', '#78716c'])
</script>

<template>
  <svg
    viewBox="0 0 80 104"
    aria-hidden="true"
  >
    <path
      fill="#dc2626"
      d="M8 0h22l22 46-20 8Z"
    />
    <path
      fill="#b91c1c"
      d="M72 0H50L28 46l20 8Z"
    />
    <path
      fill="#fff"
      d="M16 0h6l22 48-6 3ZM64 0h-6L36 48l6 3Z"
    />
    <circle
      cx="40"
      cy="70"
      r="33"
      :fill="warna[1]"
    />
    <circle
      cx="40"
      cy="70"
      r="29"
      :fill="warna[0]"
    />
    <circle
      cx="40"
      cy="70"
      r="24"
      fill="none"
      :stroke="warna[1]"
      stroke-width="1.5"
      stroke-dasharray="1 3.19"
      stroke-linecap="round"
    />
    <text
      x="40"
      y="82"
      text-anchor="middle"
      font-size="34"
      font-weight="700"
      fill="#292524"
      class="font-sans"
    >{{ angka }}</text>
  </svg>
</template>
