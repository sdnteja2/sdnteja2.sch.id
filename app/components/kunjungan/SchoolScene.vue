<script setup lang="ts">
import type { Group, Mesh } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from '@tresjs/cientos'
import { dispose as disposeObject3D, useTres } from '@tresjs/core'
import { KUNJUNGAN_MODEL_URL, type KunjunganCameraPreset } from '~/utils/kunjungan'

const props = defineProps<{
  activePreset: KunjunganCameraPreset
}>()

const emit = defineEmits<{
  loaded: []
  progress: [percent: number]
  error: [message: string]
}>()

interface OrbitControlsHandle {
  instance?: {
    target: { set: (x: number, y: number, z: number) => void }
    update: () => void
  } | null
}

// Harus "mapSize" (bukan "map-size"): TresJS membaca "shadow-map-size-width" sebagai shadow.map.sizeWidth
const shadowMapSize = {
  'shadow-mapSize-width': 2048,
  'shadow-mapSize-height': 2048
}

const model = shallowRef<Group | null>(null)
const controlsRef = shallowRef<OrbitControlsHandle | null>(null)
const { camera, invalidate } = useTres()

const applyCameraPreset = (preset: KunjunganCameraPreset) => {
  const activeCamera = camera.value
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

watch(() => props.activePreset, preset => applyCameraPreset(preset))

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
        }
      })
      model.value = gltf.scene
      applyCameraPreset(props.activePreset)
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
    v-bind="shadowMapSize"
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
