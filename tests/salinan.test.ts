import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { Database } from 'bun:sqlite'
import { SQL_SALINAN } from '../server/utils/salinan'

const KOLOM = ['NO', 'NO SURAT', 'PERIHAL', 'TANGGAL', 'PENANDATANGAN', 'JABATAN', 'URL', 'QR', 'SLUG', '', 'GENERATE']
const surat = (slug: string, centang: string) => ['1', `no-${slug}`, 'O\'Hal', '19/07/2025', 'A', 'B', 'u', '', slug, '', centang]

const skrip = (ttde: string[][]) => {
  const kirim: string[] = []
  const lembar: Record<string, unknown[][]> = { 'TTDE': [KOLOM, ...ttde], 'PRESTASI': [['Lomba', 'Tampil di Situs']], 'Pengaturan SPMB': [['2027/2028'], [''], ['']] }
  const fungsi = runInNewContext(`${readFileSync('scripts/layanan-apps-script.gs', 'utf8')}\n;({ sinkron, saatDiubah })`, {
    console: { log: () => {} },
    SpreadsheetApp: { openById: () => ({ getSpreadsheetTimeZone: () => '', getSheetByName: (n: string) => {
      const nilai = { getValues: () => lembar[n]!.map(b => [...b]), getDisplayValues: () => lembar[n]!.map(b => [...b]) }
      return { getDataRange: () => nilai, getRange: () => nilai }
    } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'k' }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: { sleep: () => {} },
    UrlFetchApp: { fetch: (_: string, o: { payload: string }) => (kirim.push(o.payload), { getContentText: () => '' }) }
  })
  return { ...fungsi, kirim }
}

test('D1 mengikuti spreadsheet: centang dilepas atau baris dihapus ikut terhapus', () => {
  const db = new Database(':memory:')
  const terap = (ttde: string[][]) => {
    const s = skrip(ttde)
    s.sinkron()
    db.transaction(() => {
      db.run(SQL_SALINAN.tabel)
      db.run(SQL_SALINAN.kosongkan)
      db.query(SQL_SALINAN.isi).run(JSON.stringify(JSON.parse(s.kirim[0]!).baris))
    })()
    return (db.query('SELECT kunci FROM salinan WHERE jenis = \'surat\' ORDER BY kunci').all() as { kunci: string }[]).map(b => b.kunci)
  }
  assert.deepEqual(terap([surat('aaaaaaaa', 'TRUE'), surat('bbbbbbbb', 'TRUE'), surat('#NAME?', 'TRUE'), surat('', 'TRUE')]), ['aaaaaaaa', 'bbbbbbbb'])
  const isi = db.query(SQL_SALINAN.baca).get('surat', 'aaaaaaaa') as { isi: string }
  assert.equal(JSON.parse(isi.isi).perihal, 'O\'Hal')
  assert.deepEqual(terap([surat('aaaaaaaa', 'FALSE'), surat('bbbbbbbb', 'TRUE')]), ['bbbbbbbb'])
  assert.deepEqual(terap([]), [])
  assert.deepEqual(JSON.parse((db.query(SQL_SALINAN.baca).get('prestasi', 'semua') as { isi: string }).isi), [])
})

test('pemicu hanya jalan untuk lembar situs dan baris yang dihapus', () => {
  const s = skrip([])
  const edit = (n: string) => ({ range: { getSheet: () => ({ getName: () => n }) } })
  s.saatDiubah(edit('MASTER'))
  s.saatDiubah({ changeType: 'EDIT' })
  assert.equal(s.kirim.length, 0)
  s.saatDiubah(edit('TTDE'))
  s.saatDiubah({ changeType: 'REMOVE_ROW' })
  assert.equal(s.kirim.length, 2)
})
