<script setup lang="ts">
// Maskot Jadu. Tanpa `mood` ia mengatur ekspresinya sendiri; geraknya di app/utils/gerakJadu.ts
const props = defineProps<{ mood?: MoodJadu }>()

const svg = useTemplateRef<SVGSVGElement>('svg')
let matikan: (() => void) | undefined

onMounted(() => {
  if (svg.value && !matchMedia('(prefers-reduced-motion: reduce)').matches) matikan = hidupkanJadu(svg.value, () => props.mood)
})
onBeforeUnmount(() => matikan?.())
</script>

<template>
  <svg
    ref="svg"
    class="jadu"
    viewBox="0 0 240 240"
    :data-mood="mood ?? 'diam'"
    aria-hidden="true"
  >
    <g class="badan"><g class="aksi"><g class="condong">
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
      <g
        class="jambul"
        fill="var(--merah)"
      >
        <path d="M120 70C100 50 102 24 124 4C138 26 138 50 120 70Z" />
        <path d="M116 72C92 64 80 46 82 24C104 32 118 48 116 72Z" />
        <path d="M124 72C132 50 146 38 166 36C164 56 150 70 124 72Z" />
      </g>
      <ellipse
        cx="120"
        cy="137"
        rx="88"
        ry="81"
        fill="var(--merah)"
      />
      <g transform="translate(0 8)"><g class="muka">
        <g
          class="pipi"
          fill="#151033"
          fill-opacity=".16"
        ><ellipse
          cx="64"
          cy="146"
          rx="13"
          ry="8"
        /><ellipse
          cx="176"
          cy="146"
          rx="13"
          ry="8"
        /></g>
        <g class="mata">
          <g class="mata-ki"><circle
            cx="86"
            cy="112"
            r="21"
            fill="#fff"
          /><g class="pupil"><circle
            cx="89"
            cy="112"
            r="11"
            fill="#151033"
          /><circle
            cx="93"
            cy="107"
            r="3.5"
            fill="#fff"
          /></g></g>
          <g class="mata-ka"><circle
            cx="154"
            cy="112"
            r="21"
            fill="#fff"
          /><g class="pupil"><circle
            cx="151"
            cy="112"
            r="11"
            fill="#151033"
          /><circle
            cx="155"
            cy="107"
            r="3.5"
            fill="#fff"
          /></g></g>
        </g>
        <g class="lengkung atas"><path d="M68 120Q86 94 104 120M136 120Q154 94 172 120" /></g>
        <g class="lengkung bawah"><path d="M68 110Q86 128 104 110M136 110Q154 128 172 110" /></g>
        <g class="lengkung miring"><path d="M70 120L102 106M170 120L138 106" /></g>
        <path
          class="paruh-b"
          fill="#151033"
          d="M100 138H140Q138 176 120 176Q102 176 100 138Z"
        />
        <path
          class="paruh-a"
          fill="var(--emas)"
          stroke="var(--emas)"
          stroke-width="6"
          stroke-linejoin="round"
          d="M120 122Q136 126 142 140Q130 142 120 154Q110 142 98 140Q104 126 120 122Z"
        />
      </g></g>
    </g></g></g>
    <g
      class="tanda"
      fill="currentColor"
      font-family="system-ui, sans-serif"
      font-weight="800"
    >
      <g class="t-tidur"><text
        x="186"
        y="50"
        font-size="24"
      >z</text><text
        x="206"
        y="28"
        font-size="32"
      >z</text></g>
      <text
        class="t-kaget"
        x="196"
        y="48"
        font-size="50"
      >!</text>
      <text
        class="t-bingung"
        x="190"
        y="50"
        font-size="50"
      >?</text>
      <g class="t-berpikir"><circle
        cx="182"
        cy="44"
        r="5"
      /><circle
        cx="200"
        cy="30"
        r="7"
      /><circle
        cx="222"
        cy="12"
        r="9"
      /></g>
    </g>
  </svg>
</template>

<style scoped>
.jadu { --merah: #ee2a24; --emas: #ffbf1f; display: block; overflow: visible; }
.dark .jadu { --merah: #ff4d45; --emas: #ffcc4a; }
.jadu * { transform-box: view-box; }
.badan, .aksi, .condong { transform-origin: 120px 216px; }
.jambul { transform-origin: 120px 70px; }
.sayap { transform-origin: 58px 150px; transition: transform .45s cubic-bezier(.34, 1.56, .64, 1); }
.mata-ki { transform-origin: 86px 112px; }
.mata-ka { transform-origin: 154px 112px; }
.mata-ki, .mata-ka { transition: transform .16s cubic-bezier(.34, 1.56, .64, 1); }
.paruh-b { transform-origin: 120px 138px; transform: scaleY(.3); transition: transform .3s cubic-bezier(.34, 1.56, .64, 1); }
.paruh-a { transform-origin: 120px 140px; transition: transform .3s cubic-bezier(.34, 1.56, .64, 1); }
.lengkung { fill: none; stroke: #151033; stroke-width: 8; stroke-linecap: round; opacity: 0; }
.pipi, .tanda > * { opacity: 0; transition: opacity .2s; }

:is([data-mood=senang], [data-mood=tidur], [data-mood=gagal]) .mata { opacity: 0; }
[data-mood=senang] .atas, [data-mood=tidur] .bawah, [data-mood=gagal] .miring { opacity: 1; }
:is([data-mood=senang], [data-mood=semangat]) .pipi { opacity: 1; }
[data-mood=senang] .paruh-b { transform: scale(1.15, 1.1); }
[data-mood=semangat] .paruh-b { transform: scaleY(.95); }
[data-mood=kaget] .paruh-b { transform: scale(.75, 1.15); }
[data-mood=bingung] .paruh-a { transform: rotate(-9deg); }
[data-mood=berpikir] .paruh-a { transform: rotate(6deg) scale(.9); }
:is([data-mood=semangat], [data-mood=kaget], [data-mood=senang]) .sayap { transform: rotate(24deg); }
:is([data-mood=tidur], [data-mood=gagal]) .sayap { transform: rotate(-44deg); }
[data-mood=tidur] .t-tidur, [data-mood=kaget] .t-kaget, [data-mood=bingung] .t-bingung, [data-mood=berpikir] .t-berpikir { opacity: 1; }

/* Hanya saat geraknya aktif; perangkat dengan kurangi gerakan mendapat gambar diam */
[data-hidup] .badan { animation: napas 2.8s ease-in-out infinite; }
[data-hidup][data-mood=semangat] .badan { animation: girang .55s ease-in-out infinite; }
[data-hidup][data-mood=berpikir] .badan { animation: pikir 1.7s ease-in-out infinite; }
[data-hidup][data-mood=menjawab] .badan { animation: cerita 1.1s ease-in-out infinite; }
[data-hidup][data-mood=menjawab] .paruh-b { animation: bicara .38s ease-in-out infinite; }
[data-hidup][data-mood=menjawab] .sayap { animation: isyarat 1.1s ease-in-out infinite; }
[data-hidup][data-mood=senang] .badan { animation: girang .5s ease-in-out infinite; }
[data-hidup][data-mood=gagal] .badan { animation: lesu 2.6s ease-in-out infinite; }
[data-hidup][data-mood=bingung] .badan { animation: miring 1.6s ease-in-out infinite; }
[data-hidup][data-mood=tidur] .badan { animation: lelap 4.4s ease-in-out infinite; }
[data-hidup][data-mood=tidur] .t-tidur text { animation: z 3s ease-in-out infinite; }
[data-hidup][data-mood=tidur] .t-tidur text + text { animation-delay: 1.1s; }
[data-hidup][data-mood=berpikir] .t-berpikir circle { animation: titik 1.2s ease-in-out infinite; }
[data-hidup][data-mood=berpikir] .t-berpikir circle:nth-child(2) { animation-delay: .18s; }
[data-hidup][data-mood=berpikir] .t-berpikir circle:nth-child(3) { animation-delay: .36s; }
@keyframes napas { 50% { transform: translateY(-5px) scale(.985, 1.025); } }
@keyframes girang { 0%, 100% { transform: scale(1.05, .95); } 50% { transform: translateY(-12px) scale(.97, 1.04); } }
@keyframes pikir { 0%, 100% { transform: rotate(-6deg); } 50% { transform: translateY(-6px) rotate(5deg); } }
@keyframes cerita { 0%, 100% { transform: rotate(-3deg); } 25% { transform: translateY(-6px) scale(.98, 1.03); } 50% { transform: rotate(3deg); } 75% { transform: translateY(-4px) scale(.98, 1.02); } }
@keyframes bicara { 0%, 100% { transform: scaleY(.3); } 30% { transform: scaleY(1); } 55% { transform: scale(.9, .5); } 80% { transform: scaleY(.85); } }
@keyframes isyarat { 0%, 100% { transform: rotate(-8deg); } 50% { transform: rotate(26deg); } }
@keyframes lesu { 0%, 100% { transform: scale(1.04, .95); } 50% { transform: scale(1.06, .91); } }
@keyframes miring { 0%, 100% { transform: rotate(-9deg); } 50% { transform: rotate(-4deg); } }
@keyframes lelap { 0%, 100% { transform: rotate(-5deg) scale(1.05, .94); } 50% { transform: rotate(-3deg) scale(1, 1.02); } }
@keyframes z { 0% { opacity: 0; transform: translateY(10px); } 40% { opacity: 1; } 100% { opacity: 0; transform: translate(10px, -18px); } }
@keyframes titik { 0%, 60%, 100% { opacity: .25; } 30% { opacity: 1; } }
</style>
