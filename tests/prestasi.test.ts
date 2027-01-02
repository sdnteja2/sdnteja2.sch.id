import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { daftarPeserta } from '../shared/utils/prestasi'

test('Apps Script prestasi: hanya yang dicentang, nama tersembunyi tanpa izin', () => {
  const kolom = ['Tahun', 'Lomba', 'Bidang', 'Tingkat', 'Peringkat', 'Jenis', 'Peserta', 'Penyelenggara', 'Link Foto', 'Tampil di Situs', 'Nama Boleh Tampil']
  const isi = [
    kolom,
    [2025, 'Puisi', 'Seni', 'Kecamatan', 'Juara 2', 'Perorangan', 'ANAK A', '', '', true, true],
    [2026, 'Voli', 'Olahraga', 'Kecamatan', 'Juara 3', 'Beregu', 'ANAK B', '', '', true, false],
    [2026, 'Catur', 'Olahraga', '', 'Juara 1', 'Perorangan', 'ANAK C', '', '', false, true],
    ['', '', '', '', '', '', '', '', '', true, false]
  ]
  const { doPost } = runInNewContext(`${readFileSync('scripts/layanan-apps-script.gs', 'utf8')}\n;({ doPost })`, {
    console,
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => ({ getDataRange: () => ({ getValues: () => isi }) }) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'k' }) },
    ContentService: { MimeType: {}, createTextOutput: (v: string) => ({ setMimeType: () => v }) }
  })
  const teks: string = doPost({ postData: { contents: '{"kunci":"k","aksi":"prestasi"}' } })
  const { prestasi } = JSON.parse(teks)
  assert.deepEqual(prestasi.map((p: { lomba: string }) => p.lomba), ['Voli', 'Puisi'])
  assert.equal(prestasi[1].peserta, 'ANAK A')
  assert.equal(teks.includes('ANAK B') || teks.includes('ANAK C'), false)
})

test('nama peserta dipisah dan tidak kapital semua', () => {
  assert.deepEqual(daftarPeserta('ANAK SATU,  M. ABDUL-AZIZ, nu\'man ,'), ['Anak Satu', 'M. Abdul-Aziz', 'Nu\'man'])
  assert.deepEqual(daftarPeserta(''), [])
})
