<script setup lang="ts">
// Nuxt UI tidak punya komponen joystick, jadi dibuat dengan elemen native + pointer events.
const model = defineModel<{ x: number, y: number }>({ required: true })

const RADIUS = 44
const base = useTemplateRef<HTMLDivElement>('base')
const knob = reactive({ x: 0, y: 0 })
let pointerId: number | null = null

const updateFromEvent = (event: PointerEvent) => {
  const rect = base.value?.getBoundingClientRect()
  if (!rect) return
  let dx = event.clientX - (rect.left + rect.width / 2)
  let dy = event.clientY - (rect.top + rect.height / 2)
  const len = Math.hypot(dx, dy)
  if (len > RADIUS) {
    dx = (dx / len) * RADIUS
    dy = (dy / len) * RADIUS
  }
  knob.x = dx
  knob.y = dy
  model.value = { x: dx / RADIUS, y: -dy / RADIUS }
}

const onDown = (event: PointerEvent) => {
  pointerId = event.pointerId
  base.value?.setPointerCapture(event.pointerId)
  updateFromEvent(event)
}

const onMove = (event: PointerEvent) => {
  if (event.pointerId === pointerId) updateFromEvent(event)
}

const onUp = (event: PointerEvent) => {
  if (event.pointerId !== pointerId) return
  pointerId = null
  knob.x = 0
  knob.y = 0
  model.value = { x: 0, y: 0 }
}
</script>

<template>
  <div
    ref="base"
    role="application"
    aria-label="Joystick untuk berjalan"
    class="relative size-28 rounded-full bg-default/70 backdrop-blur ring ring-default shadow-sm touch-none select-none"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <div
      class="absolute left-1/2 top-1/2 size-12 -ml-6 -mt-6 rounded-full bg-primary/90 shadow-md ring-2 ring-white/70"
      :style="{ transform: `translate(${knob.x}px, ${knob.y}px)` }"
    />
  </div>
</template>
