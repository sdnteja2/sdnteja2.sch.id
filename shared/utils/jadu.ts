// Pengetahuan asisten Jadu: dibuat saat build dari halaman situs (nuxt.config.ts), dibaca server/api/jadu.post.ts.
export interface PotonganJadu { judul: string, url: string, isi: string }

export const JADU_PANJANG_MAKS = 500
export const JADU_LUAR_TOPIK = 'Maaf, Jadu hanya bisa menjawab hal tentang SDN Teja II yang ada di situs ini. Untuk hal lain tentang sekolah, silakan hubungi sekolah langsung.'

/** Membersihkan markdown hasil prerender menjadi teks biasa, lalu memotongnya per judul. */
export const potongHalaman = (markdown: string, url: string): PotonganJadu[] => {
  const judulHalaman = markdown.match(/^title: "?(.+?)(?: \| SDN Teja II)?"?$/m)?.[1] ?? 'SDN Teja II'
  const teks = markdown.replaceAll('\r\n', '\n')
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^> Index of every page.*$/m, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<\/(dt|dd|h\d)>/g, '. ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\*\*/g, ' ')
    .replace(/[ \t]+/g, ' ')
  return teks.split(/\n(?= ?#{1,2} )/).flatMap((bagian) => {
    const isi = bagian.replace(/^ *#+ */gm, '').replace(/\s*\n\s*/g, '\n').trim()
    return (isi.match(/[\s\S]{1,1400}(?=\n|$)|[\s\S]{1,1400}/g) ?? [])
      .filter(p => p.trim().length > 40 && !/^Sitemap\n/.test(p))
      .map(p => ({ judul: judulHalaman, url, isi: p.trim() }))
  })
}

const KATA_UMUM = new Set('ada adalah agar aku anda apa apakah atau bagaimana bahwa bisa boleh buat cara dalam dan dari dengan di gimana ini itu jadi jika juga kalau kami kapan ke kita kok mana mau mengapa nya oleh pada saja saya sdn sd sekolah siapa sudah teja jadu tentang tolong untuk yang ya'.split(' '))
const SAMA: Record<string, string> = { murid: 'siswa', ppdb: 'spmb', umur: 'usia', lokasi: 'alamat', telepon: 'kontak', pengajar: 'guru', lomba: 'prestasi', juara: 'prestasi' }

const kata = (teks: string) => (teks.toLowerCase().match(/[a-z0-9]+/g) ?? [])
  .map(k => k.length > 6 ? k.replace(/nya$/, '') : k)
  .filter(k => k.length > 1 && !KATA_UMUM.has(k)).map(k => SAMA[k] ?? k)

/** BM25 sederhana. Cukup untuk ratusan potongan; judul halaman dihitung tiga kali. */
export const cariPotongan = (semua: PotonganJadu[], pertanyaan: string, jumlah = 6) => {
  const dicari = [...new Set(kata(pertanyaan))]
  const dokumen = semua.map(p => kata(`${p.judul} ${p.judul} ${p.judul} ${p.isi}`))
  const rata = dokumen.reduce((n, d) => n + d.length, 0) / (dokumen.length || 1)
  const skor = dokumen.map(() => 0)
  for (const k of dicari) {
    const muncul = dokumen.map(d => d.filter(w => w === k || (k.length > 4 && w.includes(k))).length)
    const df = muncul.filter(Boolean).length
    const idf = Math.log(1 + (dokumen.length - df + 0.5) / (df + 0.5))
    muncul.forEach((n, i) => {
      skor[i]! += idf * n * 2.2 / (n + 1.2 * (0.25 + 0.75 * dokumen[i]!.length / rata))
    })
  }
  return semua.map((p, i) => ({ p, s: skor[i]! })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, jumlah).map(x => x.p)
}

/** Memisahkan jawaban model dari baris SUMBER. Jawaban tanpa dasar sumber dianggap di luar topik. */
export const bacaJawaban = (mentah: string, potongan: PotonganJadu[]) => {
  const nomor = [...(mentah.match(/SUMBER\s*:\s*([\d,\s]+)/i)?.[1] ?? '').matchAll(/\d+/g)].map(m => potongan[Number(m[0]) - 1]).filter(p => !!p)
  const jawaban = mentah.replace(/SUMBER\s*:[\s\S]*$/i, '').replace(/\*\*/g, '').trim()
  if (!jawaban || !nomor.length || /TIDAK_ADA/.test(mentah)) return { jawaban: JADU_LUAR_TOPIK, sumber: [] }
  const sumber = [...new Map(nomor.map(p => [p.url, { judul: p.judul, url: p.url }])).values()].slice(0, 3)
  return { jawaban, sumber }
}
