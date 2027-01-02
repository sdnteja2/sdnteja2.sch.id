// Gerak maskot Teja, mengikuti pola Maja (majalengka.tech) dan Nuxi (nuxt.com): wajah mengejar kursor, ekspresi
// berpindah dengan pegas, kedip, kedipan sebelah, lirikan acak, tertidur, kaget, dan kejutan saat disentuh.
// Tanpa Vue supaya bisa dipakai di halaman contoh maskot juga.
export type MoodTeja = 'diam' | 'semangat' | 'berpikir' | 'menjawab' | 'senang' | 'kaget' | 'bingung' | 'gagal' | 'tidur'

type Langkah = [x: number, y: number, naik: number, putar: number, ms: number]
const JOGET: Langkah[] = [[1.1, 0.86, 0, 0, 90], [0.9, 1.13, -24, 12, 150], [1.1, 0.88, 0, 0, 100], [0.9, 1.13, -24, -12, 150], [1.1, 0.88, 0, 0, 100], [0.92, 1.1, -18, 8, 140], [1.06, 0.93, 0, 0, 90]]
const GERAKAN = {
  lompat: [[1.14, 0.8, 0, 0, 110], [0.88, 1.16, -40, 0, 190], [0.95, 1.05, -44, 0, 80], [1.15, 0.82, 0, 0, 150], [0.96, 1.05, -6, 0, 110]],
  colek: [[1.06, 0.92, 0, 0, 100], [0.95, 1.07, -12, 5, 150], [1.04, 0.96, 0, -3, 120]],
  kaget: [[1.12, 0.84, 0, 0, 60], [0.84, 1.2, -34, 0, 130], [1.1, 0.9, 0, 0, 130], [0.97, 1.03, -4, 0, 90]],
  goyah: [[1, 1, 0, 20, 70], [1, 1, 0, -20, 80], [1, 1, 0, 14, 75], [1, 1, 0, -12, 75], [1, 1, 0, 6, 70]],
  pusing: [[1.04, 0.97, 0, -10, 130], [0.97, 1.03, -4, 12, 140], [1.03, 0.98, 0, -7, 130], [0.99, 1.01, -2, 6, 120]],
  salam: [[1, 1, 0, -9, 160], [1, 1, 0, 5, 160], [1, 1, 0, -7, 160]],
  joget: JOGET
} satisfies Record<string, Langkah[]>

const MATA: Record<MoodTeja, [kiri: number, kanan: number]> = {
  diam: [1, 1], semangat: [1.14, 1.14], berpikir: [0.62, 0.9], menjawab: [1, 1], senang: [0, 0], kaget: [1.26, 1.26], bingung: [1.12, 0.6], gagal: [0, 0], tidur: [0, 0]
}
const ARAH: Partial<Record<MoodTeja, [number, number]>> = { berpikir: [9, -11], semangat: [0, -5], kaget: [0, -6], gagal: [0, 10], tidur: [0, 10], bingung: [-8, -5] }

export const hidupkanTeja = (svg: SVGSVGElement, moodLuar: () => MoodTeja | undefined) => {
  const ambil = <T extends Element>(pilih: string) => svg.querySelector(pilih) as unknown as T & ElementCSSInlineStyle
  const aksi = ambil<SVGGElement>('.aksi')
  const muka = ambil('.muka')
  const condong = ambil('.condong')
  const jambul = ambil('.jambul')
  const pupil = [...svg.querySelectorAll<SVGGElement>('.pupil')]
  const mataKiri = ambil('.mata-ki')
  const mataKanan = ambil('.mata-ka')
  const sayap = [...svg.querySelectorAll('.sayap')]
  const sentuhan = svg.closest('button') ?? svg

  const pengatur = new AbortController()
  const jam = new Set<ReturnType<typeof setTimeout>>()
  const nanti = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      jam.delete(id)
      fn()
    }, ms)
    jam.add(id)
    return id
  }
  const acak = (dari: number, sampai: number) => dari + Math.random() * (sampai - dari)

  let sendiri: MoodTeja = 'diam'
  let diatas = false
  let sibuk = false
  let kedip = false
  let sebelah = false
  let tuju = { x: 0, y: 0 }
  const kini = { x: 0, y: 0 }
  const ayun = { sudut: 0, laju: 0 }
  let lama: MoodTeja | undefined

  const mood = (): MoodTeja => moodLuar() ?? (sendiri === 'diam' && diatas ? 'semangat' : sendiri)

  const gerak = async (nama: keyof typeof GERAKAN, kepak = false) => {
    if (sibuk) return
    sibuk = true
    const langkah: Langkah[] = GERAKAN[nama]
    const total = langkah.reduce((n, l) => n + l[4], 0) + 260
    const diam = 'translateY(0) rotate(0deg) scale(1, 1)'
    let lewat = 0
    const bingkai: Keyframe[] = [{ transform: diam, offset: 0, easing: 'ease-out' }]
    for (const [x, y, naik, putar, ms] of langkah) {
      lewat += ms
      bingkai.push({ transform: `translateY(${naik}px) rotate(${putar}deg) scale(${x}, ${y})`, offset: lewat / total, easing: 'ease-in-out' })
    }
    bingkai.push({ transform: diam, offset: 1 })
    if (kepak) for (const s of sayap) s.animate([{ transform: 'rotate(-30deg)' }, { transform: 'rotate(34deg)' }], { duration: 95, iterations: Math.round(total / 190) * 2, direction: 'alternate', easing: 'ease-in-out' })
    ayun.laju += acak(5, 8) * (Math.random() < 0.5 ? -1 : 1)
    await aksi.animate(bingkai, { duration: total }).finished.catch(() => {})
    sibuk = false
  }

  const ganti = (m: MoodTeja, ms?: number) => {
    sendiri = m
    if (ms) {
      nanti(() => {
        if (sendiri === m) sendiri = 'diam'
      }, ms)
    }
  }

  let kantuk: ReturnType<typeof setTimeout> | undefined
  const tundaTidur = () => {
    clearTimeout(kantuk)
    kantuk = nanti(() => {
      if (!diatas && sendiri === 'diam') ganti('tidur')
    }, 14_000)
  }
  const bangun = () => {
    if (sendiri !== 'tidur' || moodLuar()) return false
    ganti('kaget', 800)
    gerak('kaget', true)
    return true
  }

  // Satu putaran per bingkai layar: posisi wajah mengejar target, badan ikut condong, mata memakai pegas CSS
  let bingkai = 0
  const gambar = () => {
    const m = mood()
    if (m !== lama) {
      svg.dataset.mood = m
      if (lama && m === 'senang') gerak('lompat', true)
      if (lama && m === 'gagal') gerak('goyah')
      if (lama && m === 'menjawab') gerak('colek')
      if (lama && m === 'semangat') gerak('colek', true)
      lama = m
    }
    const paksa = ARAH[m]
    const sasaran = paksa ? { x: paksa[0], y: paksa[1] } : tuju
    kini.x += (sasaran.x - kini.x) * 0.12
    kini.y += (sasaran.y - kini.y) * 0.12
    muka.style.transform = `translate(${kini.x}px, ${kini.y}px)`
    for (const p of pupil) p.style.transform = `translate(${kini.x * 0.45}px, ${kini.y * 0.45}px)`
    // Jambul tertinggal lalu berayun seperti pegas
    ayun.laju = (ayun.laju + ((sasaran.x - kini.x) * -1.6 - ayun.sudut) * 0.09) * 0.88
    ayun.sudut += ayun.laju
    jambul.style.transform = `rotate(${ayun.sudut}deg)`
    condong.style.transform = `rotate(${kini.x * 0.55}deg)`
    const [ki, ka] = MATA[m]
    mataKiri.style.transform = `scale(${Math.max(ki, 0.9)}, ${kedip || sebelah ? 0.06 : ki})`
    mataKanan.style.transform = `scale(${Math.max(ka, 0.9)}, ${kedip ? 0.06 : ka})`
    bingkai = requestAnimationFrame(gambar)
  }

  const lihat = (x: number, y: number) => {
    const k = svg.getBoundingClientRect()
    if (!k.width) return Infinity
    const dx = x - k.x - k.width / 2
    const dy = y - k.y - k.height / 2
    const jarak = Math.hypot(dx, dy) || 1
    const kuat = Math.min(13, jarak / 10)
    tuju = { x: dx / jarak * kuat, y: dy / jarak * kuat }
    return jarak
  }

  let terakhir = { x: 0, y: 0, laju: 0 }
  let kursor = 0
  window.addEventListener('pointermove', (e) => {
    terakhir = { x: e.clientX, y: e.clientY, laju: Math.hypot(e.clientX - terakhir.x, e.clientY - terakhir.y) }
    kursor = Date.now()
    const jarak = lihat(e.clientX, e.clientY)
    if (jarak < 260) bangun()
    tundaTidur()
  }, { passive: true, signal: pengatur.signal })

  // Saat orang mengetik, Teja melihat ke kolomnya
  window.addEventListener('input', (e) => {
    const k = (e.target as Element | null)?.getBoundingClientRect?.()
    if (!k) return
    kursor = Date.now()
    lihat(k.x + Math.min(k.width, 120), k.y + k.height / 2)
    bangun()
    tundaTidur()
  }, { signal: pengatur.signal })

  let hover = 0
  sentuhan.addEventListener('pointerenter', () => {
    diatas = true
    bangun()
    if (++hover === 1) nanti(() => (hover = 0), 2500)
    if (hover >= 4) {
      hover = 0
      gerak('joget', true)
    }
  }, { signal: pengatur.signal })
  sentuhan.addEventListener('pointerleave', () => {
    diatas = false
    if (terakhir.laju > 60 && !moodLuar()) {
      ganti('bingung', 1300)
      gerak('pusing')
    }
  }, { signal: pengatur.signal })

  let klik = 0
  if (sentuhan === svg) {
    svg.addEventListener('click', () => {
      if (moodLuar()) return
      if (++klik === 1) nanti(() => (klik = 0), 1400)
      if (klik === 3) {
        ganti('senang', 1500)
        gerak('joget', true)
      } else if (klik >= 6) {
        klik = 0
        ganti('bingung', 2000)
        gerak('pusing')
      } else ganti('senang', 1100)
    }, { signal: pengatur.signal })
  }

  const putarKedip = () => nanti(() => {
    const tutup = (lama: number, lagi: boolean) => {
      kedip = true
      nanti(() => {
        kedip = false
        if (lagi) nanti(() => tutup(80, false), 90)
      }, lama)
    }
    tutup(110, Math.random() < 0.2)
    putarKedip()
  }, acak(2200, 5200))

  // Kalau didiamkan, ia mencari perhatian: melirik, mengedip sebelah, mengepak, atau menyapa
  const cariPerhatian = () => nanti(() => {
    if (mood() === 'diam' && Date.now() - kursor > 1500) {
      const pilihan = Math.random()
      if (pilihan < 0.45) {
        tuju = { x: acak(-13, 13), y: acak(-9, 5) }
        nanti(() => {
          if (Date.now() - kursor > 1500) tuju = { x: 0, y: 0 }
        }, acak(700, 1400))
      } else if (pilihan < 0.65) {
        sebelah = true
        gerak('colek')
        nanti(() => (sebelah = false), 320)
      } else if (pilihan < 0.85) gerak('salam', true)
      else gerak('lompat', true)
    }
    cariPerhatian()
  }, acak(2200, 4200))

  svg.dataset.hidup = ''
  gambar()
  putarKedip()
  cariPerhatian()
  tundaTidur()
  nanti(() => {
    if (!moodLuar() && sentuhan === svg) gerak('salam', true)
  }, 450)

  return () => {
    pengatur.abort()
    cancelAnimationFrame(bingkai)
    for (const id of jam) clearTimeout(id)
  }
}
