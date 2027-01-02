import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { skemaAduan } from '../shared/utils/aduan'

const contoh = { jenis: 'Aduan', pengirim: 'Murid', isi: '=HYPERLINK("contoh")' }

test('aduan boleh tanpa nama dan nomor', () => {
  assert.deepEqual(skemaAduan.parse(contoh), { ...contoh, nama: '', wa: '' })
  assert.equal(skemaAduan.parse({ ...contoh, wa: '' }).wa, '')
  assert.equal(skemaAduan.parse({ ...contoh, wa: '+62 812-3456-7890' }).wa, '081234567890')
  for (const salah of [{ isi: 'pendek' }, { isi: 'a'.repeat(2001) }, { wa: '123' }, { jenis: 'Lain' }, { pengirim: undefined }]) {
    assert.equal(skemaAduan.safeParse({ ...contoh, ...salah }).success, false, JSON.stringify(salah))
  }
})

test('Apps Script aduan: kunci, teks aman, email tanpa isi, email gagal tidak membatalkan', () => {
  const baris: string[][] = []
  const email: string[][] = []
  let emailRusak = false
  const simpanan = new Map([['KUNCI', 'k']])
  const layanan = {
    console: { error: () => {} },
    SpreadsheetApp: { flush: () => {}, openById: () => ({ getUrl: () => 'url', getSheetByName: () => ({ appendRow: (b: string[]) => baris.push(b) }) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => simpanan.get(k) ?? null, setProperty: (k: string, v: string) => simpanan.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: { formatDate: () => '2027-01-02 08:00' },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'admin' }) },
    MailApp: { sendEmail: (...a: string[]) => {
      if (emailRusak) throw new Error('kuota')
      email.push(a)
    } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (v: string) => ({ setMimeType: () => v }) }
  }
  const skrip = runInNewContext(`${readFileSync('scripts/layanan-apps-script.gs', 'utf8')}\n;({ doPost })`, layanan)
  const kirim = (isi: object) => JSON.parse(skrip.doPost({ postData: { contents: JSON.stringify(isi) } }))
  const data = skemaAduan.parse(contoh)

  assert.deepEqual(kirim({ kunci: 'salah', aksi: 'aduan', data }), { ok: false, kode: 'kunci' })
  assert.equal(baris.length, 0)
  assert.deepEqual(kirim({ kunci: 'k', aksi: 'aduan', data }), { ok: true, nomor: 'ADU-0001' })
  assert.equal(baris[0]?.[4], `'${contoh.isi}`)
  assert.equal(baris[0]?.[7], '\'Baru')
  assert.equal(email.length, 1)
  assert.equal(email.flat().join(' ').includes('HYPERLINK'), false)
  emailRusak = true
  assert.equal(kirim({ kunci: 'k', aksi: 'aduan', data }).nomor, 'ADU-0002')
})
