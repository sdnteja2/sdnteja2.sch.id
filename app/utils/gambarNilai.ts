// Gambar nilai rapor 1080 x 1920 untuk status WhatsApp dan TikTok. Digambar di perangkat, tidak dikirim ke mana pun.
// Isi dijaga di tengah (x 120-960, y 130-1700) supaya tidak tertutup tombol kedua aplikasi itu.
const L = 1080
const T = 1920
const KIRI = 120
const LEBAR = L - KIRI * 2

// Pose senang dari app/components/jadu/Maskot.vue, tanpa gerak
const JADU = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 240 240">
<g fill="#ffbf1f"><path transform="rotate(24 58 150)" d="M62 176C22 176 2 142 10 92C26 116 44 122 66 124Z"/><path transform="matrix(-1 0 0 1 240 0) rotate(24 58 150)" d="M62 176C22 176 2 142 10 92C26 116 44 122 66 124Z"/></g>
<g fill="#ee2a24"><path d="M120 70C100 50 102 24 124 4C138 26 138 50 120 70Z"/><path d="M116 72C92 64 80 46 82 24C104 32 118 48 116 72Z"/><path d="M124 72C132 50 146 38 166 36C164 56 150 70 124 72Z"/><ellipse cx="120" cy="137" rx="88" ry="81"/></g>
<g transform="translate(0 8)"><g fill="#151033" fill-opacity=".16"><ellipse cx="64" cy="146" rx="13" ry="8"/><ellipse cx="176" cy="146" rx="13" ry="8"/></g>
<path fill="none" stroke="#151033" stroke-width="8" stroke-linecap="round" d="M68 120Q86 94 104 120M136 120Q154 94 172 120"/>
<path fill="#151033" d="M97 138H143Q141 180 120 180Q99 180 97 138Z"/>
<path fill="#ffbf1f" stroke="#ffbf1f" stroke-width="6" stroke-linejoin="round" d="M120 122Q136 126 142 140Q130 142 120 154Q110 142 98 140Q104 126 120 122Z"/></g></svg>`

async function muatGambar(src: string) {
  const g = new Image()
  g.src = src
  await g.decode()
  return g
}
const dariSvg = (svg: string) => muatGambar(`data:image/svg+xml,${encodeURIComponent(svg)}`)

export async function gambarNilai(nama: string, rapor: NilaiMurid['rapor'][number], medali?: SVGSVGElement | null): Promise<File> {
  const kanvas = document.createElement('canvas')
  kanvas.width = L
  kanvas.height = T
  const c = kanvas.getContext('2d')!
  // Mengikuti mode terang atau gelap yang sedang dipakai
  const gaya = getComputedStyle(document.documentElement)
  const warna = (v: string) => gaya.getPropertyValue(`--ui-${v}`).trim()
  const sora = (px: number) => `700 ${px}px Sora, sans-serif`
  const geist = (px: number) => `400 ${px}px Geist, sans-serif`

  let svgMedali = ''
  if (medali) {
    const salinan = medali.cloneNode(true) as SVGSVGElement
    salinan.setAttribute('width', '400')
    salinan.setAttribute('height', '520')
    salinan.querySelector('text')?.setAttribute('font-family', 'sans-serif')
    svgMedali = new XMLSerializer().serializeToString(salinan)
  }
  const [logo, jadu, gambarMedali] = await Promise.all([
    muatGambar('/logo.svg'), dariSvg(JADU), svgMedali ? dariSvg(svgMedali) : undefined,
    document.fonts.load(sora(40)), document.fonts.load(geist(40))
  ])

  const tulis = (teks: string, x: number, y: number, font: string, isi: string, rata: CanvasTextAlign = 'left', maks?: number) => {
    c.font = font
    c.fillStyle = isi
    c.textAlign = rata
    c.fillText(teks, x, y, maks)
  }

  c.fillStyle = warna('bg')
  c.fillRect(0, 0, L, T)
  c.fillStyle = warna('primary')
  c.fillRect(0, 0, L, 20)

  c.drawImage(logo, KIRI, 130, 80, 96)
  tulis('SD Negeri Teja II', KIRI + 104, 172, sora(36), warna('text-highlighted'))
  tulis('Nilai Rapor', KIRI + 104, 216, geist(32), warna('text-toned'))

  // Nama mengecil sampai muat satu baris; yang sangat panjang dipecah dua
  let ukuran = 84
  const lebarNama = (t: string) => {
    c.font = sora(ukuran)
    return c.measureText(t).width
  }
  while (ukuran > 56 && lebarNama(nama) > LEBAR) ukuran -= 2
  const baris = [nama]
  if (lebarNama(nama) > LEBAR) {
    const kata = nama.split(' ')
    const akhir = [] as string[]
    while (kata.length > 1 && lebarNama(kata.join(' ')) > LEBAR) akhir.unshift(kata.pop()!)
    baris.splice(0, 1, kata.join(' '), akhir.join(' '))
  }
  let y = 262
  for (const b of baris.filter(Boolean)) tulis(b, KIRI, y += ukuran * 1.1, sora(ukuran), warna('text-highlighted'), 'left', LEBAR)
  tulis(`${rapor.kelas}, semester ${rapor.semester}`, KIRI, y += 62, geist(38), warna('text-toned'), 'left', LEBAR)

  // Jadu berdiri di tepi atas kartu nilai
  const atasKartu = y + 470
  const sisiJadu = 470
  const xJadu = rapor.peringkat ? KIRI - 24 : (L - sisiJadu) / 2
  c.drawImage(jadu, xJadu, atasKartu - sisiJadu * 218 / 240, sisiJadu, sisiJadu)
  if (rapor.peringkat) {
    const tengah = 770
    if (gambarMedali) c.drawImage(gambarMedali, tengah - 110, atasKartu - 430, 220, 286)
    tulis(`Peringkat ${rapor.peringkat}`, tengah, atasKartu - 84, sora(54), warna('text-highlighted'), 'center')
    tulis(`dari ${rapor.siswa} murid`, tengah, atasKartu - 34, geist(36), warna('text-toned'), 'center')
  }

  const n = rapor.mapel.length
  const tinggiBaris = Math.min(96, (1610 - atasKartu - 32) / n)
  c.fillStyle = warna('bg-muted')
  c.beginPath()
  c.roundRect(KIRI, atasKartu, LEBAR, tinggiBaris * n + 32, 24)
  c.fill()
  const huruf = Math.min(40, tinggiBaris * 0.52)
  rapor.mapel.forEach((m, i) => {
    const alas = atasKartu + 16 + tinggiBaris * i
    if (i) {
      c.fillStyle = warna('border')
      c.fillRect(KIRI + 40, alas, LEBAR - 80, 2)
    }
    const garis = alas + tinggiBaris / 2 + huruf * 0.36
    c.font = geist(huruf)
    const muat = Math.min(1, (LEBAR - 190) / c.measureText(m.nama).width)
    tulis(m.nama, KIRI + 40, garis, geist(huruf * muat), warna('text'))
    tulis(m.nilai, KIRI + LEBAR - 40, garis, sora(huruf * 1.2), warna('text-highlighted'), 'right')
  })

  tulis('sdnteja2.sch.id', L / 2, 1676, sora(34), warna('primary'), 'center')
  tulis('Bukan pengganti rapor resmi', L / 2, 1720, geist(28), warna('text-toned'), 'center')

  const blob = await new Promise<Blob | null>(selesai => kanvas.toBlob(selesai, 'image/png'))
  if (!blob) throw new Error('Gambar gagal dibuat')
  const berkas = `nilai-${nama}-${rapor.semester}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return new File([blob], `${berkas}.png`, { type: 'image/png' })
}
