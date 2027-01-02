<script setup lang="ts">
const { terbuka } = useJadu()
</script>

<template>
  <UButton
    color="neutral"
    variant="ghost"
    size="sm"
    aria-label="Tanya Jadu, asisten SDN Teja II"
    class="p-1"
    @click="terbuka = true"
  >
    <JaduMaskot class="size-7" />
  </UButton>
</template>
