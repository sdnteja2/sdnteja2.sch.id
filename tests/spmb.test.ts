import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { PERSETUJUAN_SPMB, rapikanWa, skemaPendaftaran, spmbTerbuka, umurPada1Juli } from '../shared/utils/spmb'

const contoh = {
  nama: '  Anak   Contoh ', jenisKelamin: 'L', tanggalLahir: '2020-07-01', jalur: 'Domisili', namaWali: '=1+1',
  hubungan: 'Ibu', wa: '+62 812-3456-7890', alamat: 'Blok Contoh, Desa Teja', setuju: true
}

test('umur dihitung pada 1 Juli', () => {
  assert.deepEqual(umurPada1Juli('2020-07-01', '2027/2028'), { tahun: 7, bulan: 0, totalBulan: 84 })
  assert.deepEqual(umurPada1Juli('2020-07-02', '2027/2028'), { tahun: 6, bulan: 11, totalBulan: 83 })
  assert.equal(umurPada1Juli('2022-01-01', '2027/2028').totalBulan, 66)
})

test('buka dan tutup mengikuti tanggal WIB, inklusif', () => {
  const p = { tahun: '2027/2028', buka: '2027-06-01', tutup: '2027-06-10' }
  assert.equal(spmbTerbuka(p, new Date('2027-05-31T16:59:59Z')), false)
  assert.equal(spmbTerbuka(p, new Date('2027-05-31T17:00:00Z')), true)
  assert.equal(spmbTerbuka(p, new Date('2027-06-10T16:59:59Z')), true)
  assert.equal(spmbTerbuka(p, new Date('2027-06-10T17:00:00Z')), false)
  assert.equal(spmbTerbuka({ tahun: '2027/2028', buka: null, tutup: null }), false)
})

test('data pendaftaran dirapikan dan diperiksa', () => {
  const hasil = skemaPendaftaran.parse(contoh)
  assert.equal(hasil.nama, 'Anak Contoh')
  assert.equal(hasil.wa, '081234567890')
  assert.equal(rapikanWa('0812 3456 7890'), '081234567890')
  for (const salah of [{ tanggalLahir: '2020-02-31' }, { wa: '12345' }, { nama: '   ' }, { setuju: false }, { jalur: 'Prestasi' }]) {
    assert.equal(skemaPendaftaran.safeParse({ ...contoh, ...salah }).success, false, JSON.stringify(salah))
  }
})

test('Apps Script: kunci, jadwal, data ganda, nomor, dan teks aman', () => {
  const baris: string[][] = [[]]
  const atur: [string[], unknown[], unknown[]] = [['2027/2028'], [''], ['']]
  const simpanan = new Map([['KUNCI', 'k']])
  const layanan = {
    console,
    SpreadsheetApp: {
      flush: () => {},
      openById: () => ({
        getSpreadsheetTimeZone: () => 'Asia/Jakarta',
        getSheetByName: (n: string) => n === 'Pengaturan SPMB'
          ? { getRange: () => ({ getValues: () => atur }) }
          : { getDataRange: () => ({ getDisplayValues: () => baris.map(b => b.map(v => v.replace(/^'/, ''))) }), appendRow: (b: string[]) => baris.push(b) }
      })
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => simpanan.get(k) ?? null, setProperty: (k: string, v: string) => simpanan.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: { formatDate: (d: Date, _z: string, pola: string) => new Date(d.getTime() + 7 * 3600_000).toISOString().replace('T', ' ').slice(0, pola.length) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (v: string) => ({ setMimeType: () => v }) }
  }
  const skrip = runInNewContext(`${readFileSync('scripts/layanan-apps-script.gs', 'utf8')}\n;({ doPost })`, layanan)
  const kirim = (isi: object) => JSON.parse(skrip.doPost({ postData: { contents: JSON.stringify(isi) } }))
  const data = { ...skemaPendaftaran.parse(contoh), persetujuan: PERSETUJUAN_SPMB }

  assert.deepEqual(kirim({ kunci: 'salah', aksi: 'status' }), { ok: false, kode: 'kunci' })
  assert.deepEqual(kirim({ kunci: 'k', aksi: 'daftar', data }), { ok: false, kode: 'tutup' })
  atur[1] = [new Date('2020-01-01T00:00:00+07:00')]
  atur[2] = ['2099-12-31']
  assert.deepEqual(kirim({ kunci: 'k', aksi: 'status' }), { ok: true, tahun: '2027/2028', buka: '2020-01-01', tutup: '2099-12-31' })
  assert.equal(kirim({ kunci: 'k', aksi: 'daftar', data }).nomor, 'SPMB-2027-0001')
  assert.equal(kirim({ kunci: 'k', aksi: 'daftar', data: { ...data, nama: 'ANAK CONTOH' } }).nomor, 'SPMB-2027-0001')
  assert.equal(baris.length, 2)
  assert.equal(baris[1]?.[9], '\'=1+1')
  assert.equal(baris[1]?.[11], '\'081234567890')
  assert.equal(baris[1]?.[6], '\'7 tahun 0 bulan')
  assert.equal(baris[1]?.[13], `'${PERSETUJUAN_SPMB}`)
  baris.pop()
  assert.equal(kirim({ kunci: 'k', aksi: 'daftar', data }).nomor, 'SPMB-2027-0002')
})
