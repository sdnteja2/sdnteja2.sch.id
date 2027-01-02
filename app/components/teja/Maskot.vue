<script setup lang="ts">
// Maskot Teja. Tanpa `mood` ia mengatur diri sendiri: melirik kursor, berkedip, dan tertidur bila didiamkan
const props = defineProps<{ mood?: MoodTeja }>()

const svg = useTemplateRef<SVGSVGElement>('svg')
const sendiri = ref<MoodTeja>('diam')
const suasana = computed(() => props.mood ?? sendiri.value)
const arah = reactive({ x: 0, y: 0 })
const kedip = ref(false)
let kantuk: ReturnType<typeof setTimeout> | undefined
let jam: ReturnType<typeof setTimeout> | undefined

const bangun = () => {
  sendiri.value = 'diam'
  clearTimeout(kantuk)
  kantuk = setTimeout(() => (sendiri.value = 'tidur'), 12_000)
}

const lirik = (e: PointerEvent) => {
  const kotak = svg.value?.getBoundingClientRect()
  if (!kotak?.width) return
  const x = e.clientX - kotak.x - kotak.width / 2
  const y = e.clientY - kotak.y - kotak.height / 2
  const jarak = Math.hypot(x, y) || 1
  const geser = Math.min(9, jarak / 16)
  arah.x = x / jarak * geser
  arah.y = y / jarak * geser
  bangun()
}

const jadwalKedip = () => {
  jam = setTimeout(() => {
    kedip.value = ['diam', 'berpikir', 'menjawab'].includes(suasana.value)
    jam = setTimeout(() => {
      kedip.value = false
      jadwalKedip()
    }, 110)
  }, 2600 + Math.random() * 3600)
}

onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  window.addEventListener('pointermove', lirik, { passive: true })
  bangun()
  jadwalKedip()
})
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', lirik)
  clearTimeout(kantuk)
  clearTimeout(jam)
})
</script>

<template>
  <svg
    ref="svg"
    class="teja"
    :class="{ kedip }"
    :data-mood="suasana"
    :style="{ '--x': `${arah.x}px`, '--y': `${arah.y}px` }"
    viewBox="0 0 240 240"
    aria-hidden="true"
  ><g class="badan">
     <path
       class="sayap"
       fill="var(--emas)"
       d="M62 176C22 176 2 142 10 92C26 116 44 122 66 124Z"
     />
     <g transform="matrix(-1 0 0 1 240 0)"><path
       class="sayap"
       fill="var(--emas)"
       d="M62 176C22 176 2 142 10 92C26 116 44 122 66 124Z"
     /></g>
     <path
       fill="var(--merah)"
       d="M120 8C124 30 138 40 156 48C186 62 204 94 204 132C204 184 168 218 120 218C72 218 36 184 36 132C36 94 54 62 84 48C102 40 116 30 120 8Z"
     />
     <g class="muka">
       <g class="mata"><circle
         cx="86"
         cy="112"
         r="21"
         fill="#fff"
       /><circle
         cx="154"
         cy="112"
         r="21"
         fill="#fff"
       /><circle
         cx="90"
         cy="112"
         r="11"
         fill="#151033"
       /><circle
         cx="150"
         cy="112"
         r="11"
         fill="#151033"
       /></g>
       <g
         fill="none"
         stroke="#151033"
         stroke-width="8"
         stroke-linecap="round"
         stroke-linejoin="round"
       ><path
         class="lengkung atas"
         d="M70 118Q86 96 102 118M138 118Q154 96 170 118"
       /><path
         class="lengkung bawah"
         d="M70 110Q86 126 102 110M138 110Q154 126 170 110"
       /><path
         class="lengkung miring"
         d="M72 118L100 106M168 118L140 106"
       /></g>
       <path
         class="paruh-b"
         fill="#151033"
         d="M102 138H138Q136 172 120 172Q104 172 102 138Z"
       />
       <path
         fill="var(--emas)"
         stroke="var(--emas)"
         stroke-width="6"
         stroke-linejoin="round"
         d="M120 122Q136 126 142 140Q130 142 120 154Q110 142 98 140Q104 126 120 122Z"
       /></g></g>
    <g
      fill="currentColor"
      font-family="system-ui,sans-serif"
      font-weight="800"
    ><text
      class="z"
      x="186"
      y="50"
      font-size="24"
    >z</text><text
      class="z"
      x="206"
      y="28"
      font-size="32"
    >z</text></g>
  </svg>
</template>

<style scoped>
.teja{--merah:#ee2a24;--emas:#ffbf1f;display:block;overflow:visible}
.dark .teja{--merah:#ff4d45;--emas:#ffcc4a}
.teja *{transform-box:view-box}
.badan{transform-origin:120px 216px}.sayap{transform-origin:54px 140px}.mata{transform-origin:120px 112px}.paruh-b{transform-origin:120px 138px}
.sayap,.mata,.paruh-b,.muka{transition:transform .35s cubic-bezier(.34,1.56,.64,1)}
.muka{transform:translate(var(--x,0px),var(--y,0px))}
.lengkung,.z{opacity:0}.paruh-b{transform:scaleY(.3)}
.kedip .mata{opacity:0}.kedip .bawah{opacity:1}
:is([data-mood=senang],[data-mood=tidur],[data-mood=gagal]) .mata{opacity:0}
[data-mood=senang] .atas,[data-mood=tidur] .bawah,[data-mood=gagal] .miring{opacity:1}
[data-mood=senang] .paruh-b{transform:scaleY(1)}
[data-mood=berpikir]{--x:7px!important;--y:-9px!important}[data-mood=tidur]{--x:0px!important;--y:9px!important}[data-mood=gagal]{--x:0px!important;--y:8px!important}
:is([data-mood=tidur],[data-mood=gagal]) .sayap{transform:rotate(-38deg)}
@media (prefers-reduced-motion:no-preference){
.badan{animation:napas 3.2s ease-in-out infinite}
[data-mood=berpikir] .badan{animation:goyang 1.8s ease-in-out infinite}
[data-mood=menjawab] .paruh-b{animation:bicara .24s ease-in-out infinite alternate}
[data-mood=senang] .badan{animation:lompat .6s ease-in-out infinite}[data-mood=senang] .sayap{animation:kepak .15s ease-in-out infinite alternate}
[data-mood=tidur] .badan{animation-duration:5s}[data-mood=tidur] .z{animation:z 3s ease-in-out infinite}[data-mood=tidur] .z+.z{animation-delay:1.2s}}
@media (prefers-reduced-motion:reduce){[data-mood=tidur] .z{opacity:1}}
@keyframes napas{50%{transform:translateY(-3px) scale(.99,1.02)}}
@keyframes goyang{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
@keyframes bicara{from{transform:scaleY(.3)}to{transform:scaleY(1)}}
@keyframes lompat{0%,100%{transform:scale(1.06,.92)}50%{transform:translateY(-24px) scale(.97,1.04)}}
@keyframes kepak{from{transform:rotate(-20deg)}to{transform:rotate(22deg)}}
@keyframes z{0%{opacity:0;transform:translateY(8px)}40%{opacity:1}100%{opacity:0;transform:translate(8px,-14px)}}
</style>
