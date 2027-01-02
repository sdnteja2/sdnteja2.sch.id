import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { micromark } from 'micromark'

// Isi situs untuk dibaca tanpa internet di aplikasi Jadu. Ditulis ke /aplikasi.json saat build (nuxt.config.ts).
export interface HalamanAplikasi { url: string, judul: string, html: string, tanggal?: string, induk?: string }

const PAKAI = /^(spmb|data\/(sekolah|guru|siswa|bos)|publikasi\/(berita|kegiatan|artikel)\/(?!penerimaan-peserta)[^/]+|publikasi\/panduan\/[^/]+\/[^/]+)\.md$/
const TAG = new Set('p h2 h3 ul ol li table thead tbody tr th td strong em a blockquote dl dt dd aside br'.split(' '))

/** Hanya tag sederhana yang lolos, dan satu-satunya atribut adalah href https atau tautan dalam situs. */
export const bersihkanHtml = (html: string) => html
  .replace(/<(script|style|svg|iframe)[\s\S]*?<\/\1>/gi, '')
  .replace(/<(\/?)(warning|tip|note|caution)>/g, '<$1aside>')
  .replace(/<(\/?)h[1-6]/g, (_, tutup) => `<${tutup}h3`)
  .replace(/<(\/?)([a-z][\w-]*)([^>]*)>/gi, (_, tutup: string, nama: string, sisa: string) => {
    const tag = nama.toLowerCase()
    if (!TAG.has(tag)) return ' '
    const href = tag === 'a' && !tutup ? sisa.match(/href="(https:\/\/[^"]+|\/[^"/][^"]*)"/)?.[1]?.replace(/^https:\/\/sdnteja2\.sch\.id(?=\/)/, '') : undefined
    return `<${tutup}${tag}${href ? ` href="${href}"` : ''}>`
  })
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/\*\*/g, '')
  .replace(/\s+/g, ' ')
  .replace(/<(p|li|aside|h3|strong)>\s*<\/\1>/g, '')
  .replace(/> </g, '><')
  .trim()

/** Tabel bergaris (GFM) menjadi HTML, karena micromark tanpa tambahan tidak mengenalinya. */
const tabel = (blok: string) => {
  const baris = blok.trim().split('\n').map(b => b.trim().slice(1, -1).split('|').map(s => s.trim().replace(/^\*+|\*+$/g, '')))
  const sel = (b: string[], t: string) => `<tr>${b.map(s => `<${t}>${s}</${t}>`).join('')}</tr>`
  return `\n<table>${baris.filter((_, n) => n !== 1).map((b, n) => sel(b, n ? 'td' : 'th')).join('')}</table>\n\n`
}

export const halamanDariMarkdown = (md: string, url: string): HalamanAplikasi => {
  const teks = md.replaceAll('\r\n', '\n')
  const isi = teks
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/^> Index of every page.*$/m, '')
    .replace(/\n## Sitemap\n[\s\S]*$/, '')
    .replace(/^\[Home\]\(.*$/m, '')
    .replace(/^# .*$/m, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/^\[(Kegiatan (Sebelumnya|Selanjutnya)|Kembali ke Daftar)[\s\S]*$/m, '')
    .replace(/^## \**Galeri Dokumentasi[\s\S]*$/m, '[Lihat foto di situs sekolah](https://sdnteja2.sch.id' + url + '#foto)')
    .replace(/(?:^ *\|.*\|[ \t]*\n?)+/gm, tabel)
    .replace(/^(Kategori:|Media Sosial|\[(Instagram|Facebook|WhatsApp) .*)$/gm, '')
    .replace(/\*{4}/g, ' · ')
    .replace(/^([A-Z][\w ]{2,20})\*\*(?=\S)/gm, '$1: **')
    .replace(/\*\*([^*\n]+?)\s+\*\*/g, '**$1** ')
  return {
    url,
    judul: teks.match(/^title: "?(.+?)(?: \| SDN Teja II)?"?$/m)?.[1] ?? 'SDN Teja II',
    html: bersihkanHtml(micromark(isi, { allowDangerousHtml: true }))
  }
}

const muka = (berkas: string) => {
  const teks = readFileSync(berkas, 'utf-8')
  return berkas.endsWith('.md') ? teks.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '' : teks
}

/** Membaca halaman .md hasil prerender, lalu menambah tanggal dan nama panduan dari folder content. */
export const buatHalamanAplikasi = (folder: string, content = 'content') => {
  const asal = new Map<string, string>()
  for (const f of readdirSync(content, { recursive: true, encoding: 'utf-8' })) {
    if (/\.(md|ya?ml)$/.test(f)) asal.set(f.replaceAll('\\', '/').replace(/(^|\/)\d+\./g, '$1').replace(/\.\w+$/, ''), resolve(content, f))
  }
  return readdirSync(folder, { recursive: true, encoding: 'utf-8' })
    .map(f => f.replaceAll('\\', '/'))
    .filter(f => PAKAI.test(f))
    .map((f) => {
      const halaman = halamanDariMarkdown(readFileSync(resolve(folder, f), 'utf-8'), `/${f.slice(0, -3)}`)
      const sumber = asal.get(f.replace('publikasi/', '').slice(0, -3))
      if (!sumber || !existsSync(sumber)) return halaman
      const fm = muka(sumber)
      const tanggal = fm.match(/^date: ['"]?(\d{4}-\d{2}-\d{2})/m)?.[1]
      const induk = fm.match(/^guideTitle: "(.+)"$/m)?.[1]
      return { ...halaman, ...(tanggal && { tanggal }), ...(induk && { induk }) }
    })
    .sort((a, b) => (b.tanggal ?? '').localeCompare(a.tanggal ?? '') || a.url.localeCompare(b.url))
}
