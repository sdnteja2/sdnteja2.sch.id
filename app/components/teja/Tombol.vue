<script setup lang="ts">
const { terbuka } = useTeja()
</script>

<template>
  <UButton
    color="neutral"
    variant="ghost"
    size="sm"
    aria-label="Tanya Teja, asisten SDN Teja II"
    class="p-1"
    @click="terbuka = true"
  >
    <TejaMaskot class="size-7" />
  </UButton>
</template>
