<script setup lang="ts">
const { terbuka } = useTeja()
</script>

<template>
  <UButton
    color="neutral"
    variant="ghost"
    size="sm"
    aria-label="Tanya Teja, asisten SDN Teja II"
    class="max-lg:p-1.5"
    @click="terbuka = true"
  >
    <TejaMaskot class="size-6" />
    <span class="hidden lg:inline">Tanya Teja</span>
  </UButton>
</template>
