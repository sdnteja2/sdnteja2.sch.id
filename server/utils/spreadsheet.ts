import type { H3Event } from 'h3'

type EnvFormulir = { SPMB_LIMIT?: { limit: (opsi: { key: string }) => Promise<{ success: boolean }> } }

/** Batas permintaan per alamat IP (angka di wrangler.json); IP tidak disimpan. */
export const batasiFormulir = async (event: H3Event) => {
  const env: EnvFormulir = event.context.cloudflare?.env ?? {}
  const hasil = await env.SPMB_LIMIT?.limit({ key: getHeader(event, 'cf-connecting-ip') ?? 'lokal' })
  if (hasil && !hasil.success) {
    throw createError({ statusCode: 429, statusMessage: 'Terlalu banyak percobaan, tunggu satu menit' })
  }
}

/** Memanggil Apps Script milik spreadsheet sekolah (scripts/layanan-apps-script.gs). */
export const panggilSpreadsheet = async <T>(event: H3Event, isi: { aksi: 'status' | 'daftar' | 'aduan' | 'prestasi' | 'rekap', data?: unknown }) => {
  const { url, kunci } = useRuntimeConfig(event).spmb
  if (!url || !kunci) throw createError({ statusCode: 503, statusMessage: 'Formulir belum aktif. Silakan hubungi sekolah langsung' })

  type Balasan = ({ ok: true } & T) | { ok: false, kode: string }
  const balasan = await $fetch<Balasan>(url, { method: 'POST', body: { ...isi, kunci }, timeout: 25_000, retry: 0 })
    .catch(() => null)
  if (balasan?.ok) return balasan
  if (balasan?.ok === false && balasan.kode === 'tutup') {
    throw createError({ statusCode: 403, statusMessage: 'Formulir SPMB sedang ditutup' })
  }
  if (balasan?.ok === false && balasan.kode === 'kelas') {
    throw createError({ statusCode: 403, statusMessage: 'Kode kelas tidak dikenal. Tanyakan kepada guru kelas' })
  }
  console.error('Spreadsheet sekolah gagal:', balasan?.ok === false ? balasan.kode : 'tidak ada balasan yang dikenali')
  throw createError({ statusCode: 502, statusMessage: 'Data belum tersimpan. Coba lagi sebentar lagi atau hubungi sekolah' })
}
