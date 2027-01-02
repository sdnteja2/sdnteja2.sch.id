import type { H3Event } from 'h3'

/**
 * Salinan data spreadsheet di D1 supaya situs tidak menunggu Apps Script. Spreadsheet tetap sumbernya:
 * setiap sinkron mengganti SELURUH isi tabel, jadi baris yang dihapus atau centangnya dilepas ikut hilang.
 */
type D1 = {
  prepare: (sql: string) => { bind: (...nilai: unknown[]) => { first: <T>() => Promise<T | null> } }
  batch: (isi: unknown[]) => Promise<unknown>
}

export interface BarisSalinan { jenis: 'surat' | 'prestasi' | 'spmb' | 'guru' | 'alumni' | 'siswa' | 'nilai' | 'bos' | 'video' | 'riset', kunci: string, isi: object }

export const SQL_SALINAN = {
  tabel: 'CREATE TABLE IF NOT EXISTS salinan (jenis TEXT NOT NULL, kunci TEXT NOT NULL, isi TEXT NOT NULL, PRIMARY KEY (jenis, kunci))',
  kosongkan: 'DELETE FROM salinan',
  isi: `INSERT OR REPLACE INTO salinan SELECT value ->> 'jenis', value ->> 'kunci', value -> 'isi' FROM json_each(?1)`,
  baca: 'SELECT isi FROM salinan WHERE jenis = ?1 AND kunci = ?2'
}

export const d1Salinan = (event: H3Event): D1 | undefined => event.context.cloudflare?.env?.DATA

/** Satu batch D1 adalah satu transaksi: pengunjung tidak pernah melihat tabel setengah terisi. */
export const gantiSalinan = (db: D1, baris: BarisSalinan[]) => db.batch([
  db.prepare(SQL_SALINAN.tabel),
  db.prepare(SQL_SALINAN.kosongkan),
  db.prepare(SQL_SALINAN.isi).bind(JSON.stringify(baris))
])

/** `null` bila barisnya memang tidak ada; galat D1 dilempar supaya pemanggil yang memutuskan. */
export const bacaSalinan = async <T>(db: D1, jenis: BarisSalinan['jenis'], kunci: string): Promise<T | null> => {
  const baris = await db.prepare(SQL_SALINAN.baca).bind(jenis, kunci).first<{ isi: string }>()
  return baris && JSON.parse(baris.isi)
}
