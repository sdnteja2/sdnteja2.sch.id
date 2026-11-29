#!/usr/bin/env node
/**
 * Pindahkan PDF buku dari Google Drive ke Cloudflare R2 (server statis seperti SIBI).
 *
 * Untuk setiap content/buku/*.yml yang punya `driveId` tetapi belum punya `pdfUrl`:
 *   1. unduh PDF dari Google Drive ke .cache/buku-pdf/
 *   2. unggah ke R2 lewat wrangler (Cache-Control 1 tahun, immutable)
 *   3. pastikan URL publiknya bisa dibaca per bagian (HTTP 206)
 *   4. tambahkan baris `pdfUrl: '...'` ke file .yml
 *
 * Aman dijalankan ulang: buku yang sudah punya `pdfUrl` dilewati.
 *
 * Pemakaian:
 *   node scripts/migrasi-pdf-r2.mjs --bucket sdnteja2-buku --base https://pdf.sdnteja2.sch.id
 *   node scripts/migrasi-pdf-r2.mjs --bucket sdnteja2-buku --base https://pdf.sdnteja2.sch.id --limit 3
 *   node scripts/migrasi-pdf-r2.mjs --dry-run --base https://pdf.sdnteja2.sch.id
 *
 * Opsi:
 *   --bucket <nama>   nama bucket R2 (wajib kecuali --dry-run)
 *   --base <url>      URL publik bucket, tanpa garis miring di akhir (wajib)
 *   --limit <n>       proses n buku saja (untuk uji coba)
 *   --keep            jangan hapus berkas PDF lokal setelah berhasil diunggah
 *   --dry-run         hanya tampilkan rencana, tanpa mengunduh/mengunggah/mengubah berkas
 */

import { spawnSync } from 'node:child_process'
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, openSync, readSync, closeSync } from 'node:fs'
import { resolve, basename } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const args = process.argv.slice(2)
const flag = name => args.includes(`--${name}`)
const option = (name) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : undefined
}

const bucket = option('bucket')
const base = option('base')?.replace(/\/+$/, '')
const limit = Number(option('limit') || Infinity)
const dryRun = flag('dry-run')
const keep = flag('keep')

if (!base || !/^https:\/\//.test(base)) {
  console.error('✖ --base wajib diisi dengan URL https publik bucket R2, mis. https://pdf.sdnteja2.sch.id')
  process.exit(1)
}
if (!dryRun && !bucket) {
  console.error('✖ --bucket wajib diisi (nama bucket R2)')
  process.exit(1)
}

const ROOT = resolve(import.meta.dirname, '..')
const CONTENT_DIR = resolve(ROOT, 'content/buku')
const CACHE_DIR = resolve(ROOT, '.cache/buku-pdf')
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

const readField = (text, key) => {
  const m = text.match(new RegExp(`^${key}:\\s*['"]?([^'"\\n]+?)['"]?\\s*$`, 'm'))
  return m ? m[1].trim() : undefined
}

const isPdf = (file) => {
  const fd = openSync(file, 'r')
  const buf = Buffer.alloc(5)
  readSync(fd, buf, 0, 5, 0)
  closeSync(fd)
  return buf.toString() === '%PDF-'
}

async function download(driveId, dest) {
  const res = await fetch(
    `https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`,
    { headers: { 'User-Agent': USER_AGENT }, redirect: 'follow' }
  )
  if (!res.ok || !res.body) throw new Error(`Google Drive status ${res.status}`)
  const type = (res.headers.get('content-type') || '').split(';')[0]
  if (type === 'text/html') throw new Error('Google Drive mengembalikan HTML (berkas tidak publik / kuota habis)')
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest))
  if (!isPdf(dest)) throw new Error('berkas hasil unduhan bukan PDF')
}

function upload(file, key) {
  const result = spawnSync('npx', [
    '--yes', 'wrangler@4', 'r2', 'object', 'put', `${bucket}/${key}`,
    '--file', file,
    '--content-type', 'application/pdf',
    '--cache-control', '"public, max-age=31536000, immutable"',
    '--remote'
  ], { stdio: 'inherit', shell: true, cwd: ROOT })
  if (result.status !== 0) throw new Error(`wrangler keluar dengan kode ${result.status}`)
}

async function verify(url) {
  const res = await fetch(url, { headers: { Range: 'bytes=0-1023' } })
  if (res.status !== 206) throw new Error(`URL publik tidak mendukung Range (status ${res.status}): ${url}`)
  const head = Buffer.from(await res.arrayBuffer()).subarray(0, 5).toString()
  if (head !== '%PDF-') throw new Error(`URL publik tidak mengembalikan PDF: ${url}`)
}

const files = readdirSync(CONTENT_DIR).filter(f => f.endsWith('.yml')).sort()
const todo = []
for (const f of files) {
  const path = resolve(CONTENT_DIR, f)
  const text = readFileSync(path, 'utf8')
  if (readField(text, 'pdfUrl')) continue
  const driveId = readField(text, 'driveId')
  if (!driveId) {
    console.warn(`⚠ ${f}: tidak punya driveId, dilewati`)
    continue
  }
  todo.push({ path, text, driveId, slug: basename(f, '.yml') })
}

const batch = todo.slice(0, limit)
console.log(`${files.length} buku, ${todo.length} belum punya pdfUrl, diproses sekarang: ${batch.length}${dryRun ? ' (dry-run)' : ''}\n`)

if (dryRun) {
  for (const b of batch) console.log(`• ${b.slug}\n    ${base}/buku/${b.slug}.pdf`)
  process.exit(0)
}

mkdirSync(CACHE_DIR, { recursive: true })
let ok = 0
const failed = []

for (const [i, b] of batch.entries()) {
  const key = `buku/${b.slug}.pdf`
  const local = resolve(CACHE_DIR, `${b.slug}.pdf`)
  const url = `${base}/${key}`
  console.log(`[${i + 1}/${batch.length}] ${b.slug}`)
  try {
    if (!existsSync(local) || !isPdf(local)) {
      process.stdout.write('  ↓ mengunduh dari Google Drive... ')
      await download(b.driveId, local)
      console.log(`${(statSync(local).size / 1e6).toFixed(1)} MB`)
    }
    console.log('  ↑ mengunggah ke R2...')
    upload(local, key)
    process.stdout.write('  ✓ memeriksa URL publik... ')
    await verify(url)
    console.log('OK')
    writeFileSync(b.path, `${b.text.replace(/\s*$/, '')}\npdfUrl: '${url}'\n`, 'utf8')
    if (!keep) rmSync(local, { force: true })
    ok++
  } catch (err) {
    console.log(`\n  ✖ gagal: ${err.message}`)
    failed.push(b.slug)
  }
}

console.log(`\nSelesai: ${ok} berhasil, ${failed.length} gagal.`)
if (failed.length) {
  console.log('Gagal (jalankan ulang script untuk mencoba lagi):')
  for (const s of failed) console.log(`  - ${s}`)
  process.exit(1)
}
