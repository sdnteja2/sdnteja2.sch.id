<script setup lang="ts">
import type { Group, Mesh, MeshStandardMaterial, PerspectiveCamera } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from '@tresjs/cientos'
import { dispose as disposeObject3D, useTres } from '@tresjs/core'
import { KUNJUNGAN_MODEL_URL, type KunjunganCameraPreset, type KunjunganMode, type KunjunganWalkPoint } from '~/utils/kunjungan'
import { KunjunganWalker, type WalkInput } from '~/utils/kunjunganWalk'

const props = defineProps<{
  activePreset: KunjunganCameraPreset
  mode: KunjunganMode
  walkPoint: KunjunganWalkPoint
  /** Arah dari joystick layar sentuh, x = kanan, y = maju, masing-masing -1..1. */
  joystick: { x: number, y: number }
}>()

const emit = defineEmits<{
  loaded: []
  progress: [percent: number]
  error: [message: string]
  room: [label: string]
}>()

interface OrbitControlsHandle {
  instance?: {
    target: { set: (x: number, y: number, z: number) => void }
    update: () => void
  } | null
}

// Harus "mapSize"/"normalBias" (bukan kebab-case): TresJS membaca "shadow-map-size-width" sebagai shadow.map.sizeWidth.
// Bias mencegah pola riak (shadow acne) di permukaan tanah yang luas.
const shadowOptions = {
  'shadow-mapSize-width': 2048,
  'shadow-mapSize-height': 2048,
  'shadow-bias': -0.0005,
  'shadow-normalBias': 0.04
}

const model = shallowRef<Group | null>(null)
const controlsRef = shallowRef<OrbitControlsHandle | null>(null)
const { camera, invalidate, renderer } = useTres()

const perspective = () => camera.value as PerspectiveCamera | undefined

// ----- Mode Lihat (orbit) -----
const applyCameraPreset = (preset: KunjunganCameraPreset) => {
  const activeCamera = perspective()
  if (!activeCamera) return
  activeCamera.position.set(...preset.position)
  const controls = controlsRef.value?.instance
  if (controls) {
    controls.target.set(...preset.target)
    controls.update()
  } else {
    activeCamera.lookAt(...preset.target)
  }
  invalidate()
}

watch(() => props.activePreset, (preset) => {
  if (props.mode === 'lihat') applyCameraPreset(preset)
})

// ----- Mode Jelajah (sudut pandang orang) -----
let walker: KunjunganWalker | null = null
const keys = new Set<string>()
let rafId = 0
let lastTime = 0
let lastRoom = ''

const setLens = (fov: number, near: number) => {
  const cam = perspective()
  if (!cam) return
  cam.fov = fov
  cam.near = near
  cam.updateProjectionMatrix()
}

const readInput = (): WalkInput => {
  const has = (...codes: string[]) => codes.some(code => keys.has(code))
  const forward = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0) + props.joystick.y
  const strafe = (has('KeyD') ? 1 : 0) - (has('KeyA') ? 1 : 0) + props.joystick.x
  const turn = (has('ArrowRight', 'KeyE') ? 1 : 0) - (has('ArrowLeft', 'KeyQ') ? 1 : 0)
  const clamp = (v: number) => Math.max(-1, Math.min(1, v))
  return { forward: clamp(forward), strafe: clamp(strafe), turn, run: has('ShiftLeft', 'ShiftRight') }
}

const tick = (time: number) => {
  rafId = requestAnimationFrame(tick)
  const cam = perspective()
  if (!walker || !cam) return
  const dt = Math.min(0.05, (time - lastTime) / 1000 || 0)
  lastTime = time
  if (walker.update(dt, readInput(), cam)) invalidate()
  if (walker.nearbyRoom !== lastRoom) {
    lastRoom = walker.nearbyRoom
    emit('room', lastRoom)
  }
}

const isTypingTarget = (target: EventTarget | null) => {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

const WALK_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'])

const onKeyDown = (event: KeyboardEvent) => {
  if (!WALK_KEYS.has(event.code) || isTypingTarget(event.target) || event.ctrlKey || event.metaKey || event.altKey) return
  keys.add(event.code)
  // Panah tidak boleh menggulir halaman saat sedang berjalan
  if (event.code.startsWith('Arrow')) event.preventDefault()
}
const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code)
const onBlur = () => keys.clear()

// Seret di kanvas untuk menoleh
let dragId: number | null = null
let dragX = 0
let dragY = 0
const onPointerDown = (event: PointerEvent) => {
  if (event.button !== 0) return
  dragId = event.pointerId
  dragX = event.clientX
  dragY = event.clientY
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}
const onPointerMove = (event: PointerEvent) => {
  if (event.pointerId !== dragId || !walker) return
  walker.look(event.clientX - dragX, event.clientY - dragY)
  dragX = event.clientX
  dragY = event.clientY
  const cam = perspective()
  if (cam) walker.update(0, { forward: 0, strafe: 0, turn: 0, run: false }, cam)
  invalidate()
}
const onPointerUp = (event: PointerEvent) => {
  if (event.pointerId === dragId) dragId = null
}

const canvasEl = () => (renderer as { domElement?: HTMLCanvasElement }).domElement

const startWalk = () => {
  const cam = perspective()
  if (!walker || !cam) return
  setLens(70, 0.08)
  walker.spawn(props.walkPoint, cam)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)
  const el = canvasEl()
  el?.addEventListener('pointerdown', onPointerDown)
  el?.addEventListener('pointermove', onPointerMove)
  el?.addEventListener('pointerup', onPointerUp)
  el?.addEventListener('pointercancel', onPointerUp)
  if (el) el.style.touchAction = 'none'
  lastTime = performance.now()
  cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(tick)
  invalidate()
}

const stopWalk = () => {
  cancelAnimationFrame(rafId)
  rafId = 0
  keys.clear()
  dragId = null
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  window.removeEventListener('blur', onBlur)
  const el = canvasEl()
  el?.removeEventListener('pointerdown', onPointerDown)
  el?.removeEventListener('pointermove', onPointerMove)
  el?.removeEventListener('pointerup', onPointerUp)
  el?.removeEventListener('pointercancel', onPointerUp)
  if (el) el.style.touchAction = ''
  walker?.resetDoors()
  if (lastRoom) {
    lastRoom = ''
    emit('room', '')
  }
}

watch(() => props.mode, async (mode) => {
  if (!model.value) return
  if (mode === 'jelajah') {
    startWalk()
  } else {
    stopWalk()
    setLens(45, 0.2)
    // OrbitControls dipasang ulang lewat v-if; tunggu sampai siap sebelum memasang preset
    await nextTick()
    applyCameraPreset(props.activePreset)
  }
})

watch(() => props.walkPoint, (point) => {
  const cam = perspective()
  if (props.mode !== 'jelajah' || !walker || !cam) return
  walker.spawn(point, cam)
  invalidate()
})

let unmounted = false

onMounted(() => {
  new GLTFLoader().load(
    KUNJUNGAN_MODEL_URL,
    (gltf) => {
      if (unmounted) {
        disposeObject3D(gltf.scene)
        return
      }
      gltf.scene.traverse((child) => {
        if ((child as Mesh).isMesh) {
          child.castShadow = true
          child.receiveShadow = true
          // Tekstur paving dan granit dilihat dari sudut miring; anisotropi mengurangi pola moiré
          const material = (child as Mesh).material as MeshStandardMaterial
          if (material.map) material.map.anisotropy = 8
        }
      })
      model.value = gltf.scene
      walker = new KunjunganWalker(gltf.scene)
      if (props.mode === 'jelajah') startWalk()
      else applyCameraPreset(props.activePreset)
      emit('loaded')
    },
    (event) => {
      if (event.total > 0) {
        emit('progress', Math.round((event.loaded / event.total) * 100))
      }
    },
    (err) => {
      emit('error', err instanceof Error ? err.message : 'Gagal memuat model 3D')
    }
  )
})

onBeforeUnmount(() => {
  unmounted = true
  stopWalk()
  walker = null
  if (model.value) {
    disposeObject3D(model.value)
    model.value = null
  }
})
</script>

<template>
  <TresPerspectiveCamera
    :position="activePreset.position"
    :fov="45"
    :near="0.2"
    :far="500"
  />
  <OrbitControls
    v-if="mode === 'lihat'"
    ref="controlsRef"
    :enable-damping="true"
    :damping-factor="0.08"
    :max-polar-angle="Math.PI / 2 - 0.03"
    :min-distance="4"
    :max-distance="140"
  />

  <TresHemisphereLight :args="['#fff2dc', '#e58e54', 1.25]" />
  <TresDirectionalLight
    :position="[35, 55, 25]"
    :intensity="2.3"
    color="#ffe1bc"
    cast-shadow
    v-bind="shadowOptions"
    :shadow-camera-near="1"
    :shadow-camera-far="160"
    :shadow-camera-left="-55"
    :shadow-camera-right="55"
    :shadow-camera-top="55"
    :shadow-camera-bottom="-55"
  />

  <primitive
    v-if="model"
    :object="model"
  />
</template>
