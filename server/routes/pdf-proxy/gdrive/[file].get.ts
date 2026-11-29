/**
 * Proxy PDF Google Drive dengan dukungan HTTP Range.
 *
 * Menggantikan proxy bawaan nuxt-pdf-kit (dimatikan lewat `pdfKit.gdriveProxy: false`)
 * yang selalu mengalirkan berkas utuh tanpa `Content-Length`, sehingga pdf.js harus
 * menunggu seluruh buku (±10 MB) terunduh sebelum halaman pertama tampil.
 *
 * Dengan meneruskan header `Range` ke Google Drive, pdf.js cukup mengambil potongan
 * kecil (xref + halaman yang sedang dibaca) dan halaman pertama tampil jauh lebih cepat.
 */

const FILE_ID = /^[\w-]{10,200}$/
// Hanya satu rentang byte sederhana, mis. "bytes=0-65535" atau "bytes=1000-"
const SINGLE_RANGE = /^bytes=\d*-\d*$/
const PDF_TYPES = ['application/pdf', 'application/octet-stream', 'binary/octet-stream']
const PASSTHROUGH_HEADERS = ['content-length', 'content-range', 'last-modified', 'etag']

// Google Drive menolak permintaan yang tidak terlihat seperti browser
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

export default defineEventHandler(async (event) => {
  const fileId = (getRouterParam(event, 'file') || '').replace(/\.pdf$/i, '').trim()
  if (!FILE_ID.test(fileId)) {
    throw createError({ statusCode: 400, statusMessage: 'ID berkas Google Drive tidak valid' })
  }

  const upstreamHeaders: Record<string, string> = {
    'User-Agent': USER_AGENT,
    'Accept': '*/*'
  }
  const range = getRequestHeader(event, 'range')
  if (range && SINGLE_RANGE.test(range.trim())) {
    upstreamHeaders.Range = range.trim()
  }

  let upstream: Response
  try {
    // `confirm=t` melewati halaman peringatan pemindaian virus untuk berkas besar
    upstream = await fetch(
      `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`,
      { headers: upstreamHeaders, redirect: 'follow' }
    )
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'Tidak dapat menghubungi Google Drive' })
  }

  const headers = new Headers({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `inline; filename="${fileId}.pdf"`,
    'Accept-Ranges': 'bytes',
    // no-transform: cegah CDN mengompresi PDF, karena pdf.js butuh Content-Length asli untuk mode Range
    'Cache-Control': 'public, max-age=86400, no-transform',
    'X-Robots-Tag': 'noindex, nofollow'
  })

  if (upstream.status === 416) {
    const contentRange = upstream.headers.get('content-range')
    if (contentRange) headers.set('Content-Range', contentRange)
    return new Response(null, { status: 416, headers })
  }

  if (!upstream.ok) {
    throw createError({
      statusCode: upstream.status === 404 ? 404 : 502,
      statusMessage: `Google Drive mengembalikan status ${upstream.status}`
    })
  }

  const contentType = (upstream.headers.get('content-type') || '').split(';')[0]!.trim().toLowerCase()
  if (contentType === 'text/html') {
    throw createError({
      statusCode: 502,
      statusMessage: 'Google Drive mengembalikan halaman HTML, bukan PDF (berkas tidak publik atau kuota unduhan habis)'
    })
  }
  if (contentType && !PDF_TYPES.includes(contentType)) {
    throw createError({ statusCode: 415, statusMessage: `Berkas Google Drive bukan PDF (${contentType})` })
  }

  for (const name of PASSTHROUGH_HEADERS) {
    const value = upstream.headers.get(name)
    if (value) headers.set(name, value)
  }

  return new Response(upstream.body, { status: upstream.status, headers })
})
