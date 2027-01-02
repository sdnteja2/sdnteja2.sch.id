/* eslint-disable @typescript-eslint/no-explicit-any */
export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  const config = useRuntimeConfig(event)

  // Pastikan data SELALU instan dan real-time (tanpa cache di browser maupun CDN)
  setHeader(event, 'Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0')
  setHeader(event, 'Pragma', 'no-cache')
  setHeader(event, 'Expires', '0')
  setHeader(event, 'Surrogate-Control', 'no-store')

  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Parameter slug diperlukan'
    })
  }

  // Salinan D1 sudah ada (jadwal SPMB selalu ikut tersalin): jawabannya final. Skrip lama tidak ditanya lagi
  // supaya surat yang centangnya dilepas tidak muncul kembali sebagai surat asli.
  const db = d1Salinan(event)
  if (db) {
    try {
      const surat = await bacaSalinan<object>(db, 'surat', slug)
      if (surat) return { status: 'success', data: surat }
      if (await bacaSalinan(db, 'spmb', 'pengaturan')) return { status: 'error', message: 'Data surat tidak ditemukan.' }
    } catch (error) {
      console.error('D1 gagal dibaca:', error)
      return { status: 'error', message: 'Data surat belum bisa dibaca. Coba lagi sebentar lagi.' }
    }
  }

  // URL Google Apps Script Web App (diambil dari env NUXT_PUBLIC_APPS_SCRIPT_URL)
  const scriptUrl = config.public?.appsScriptUrl || process.env.NUXT_PUBLIC_APPS_SCRIPT_URL

  if (!scriptUrl) {
    return {
      status: 'pending_setup',
      message: 'URL Google Apps Script belum dikonfigurasi di environment variable.',
      slug
    }
  }

  try {
    // Tambahkan parameter timestamp agar Google Apps Script selalu membaca data baris terbaru dari Spreadsheet
    const targetUrl = `${scriptUrl}?action=tte&slug=${encodeURIComponent(slug)}&_t=${Date.now()}`
    const res = await $fetch<any>(targetUrl, {
      timeout: 12000,
      retry: 1
    })

    return res
  } catch (error: any) {
    console.error('Gagal mengambil data verifikasi dari Google Apps Script:', error)
    return {
      status: 'error',
      message: 'Gagal terhubung ke basis data Google Spreadsheet.',
      error: error?.message || 'Unknown error'
    }
  }
})
