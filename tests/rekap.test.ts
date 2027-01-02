import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { pekanDiterima, skemaRekap } from '../shared/utils/rekap'

const contoh = () => ({ kode: 'abc234', absen: 7, pekan: pekanDiterima()[0]!, kebiasaan: [3, 5, 2, 5, 4, 1, 0], terisi: 6, sah: 5, perangkat: 'k3x9q1', setuju: true as const })

test('pekan mengikuti waktu Jakarta', () => {
  assert.deepEqual(pekanDiterima(new Date('2027-01-03T16:00:00Z')), ['2026-12-28', '2026-12-21'])
  assert.deepEqual(pekanDiterima(new Date('2027-01-03T17:30:00Z')), ['2027-01-04', '2026-12-28'])
})

test('rekap yang tidak masuk akal ditolak', () => {
  assert.equal(skemaRekap.parse(contoh()).kode, 'ABC234')
  for (const salah of [{ pekan: '2026-01-05' }, { absen: 0 }, { absen: 1.5 }, { sah: 7 }, { kebiasaan: [6, 0, 0, 0, 0, 0, 0] }, { kebiasaan: [1] }, { setuju: false }, { kode: '=A1' }, { perangkat: '=1' }]) {
    assert.equal(skemaRekap.safeParse({ ...contoh(), ...salah }).success, false, JSON.stringify(salah))
  }
})

test('Apps Script: kode salah ditolak, kirim ulang memperbarui, HP lain menjadi baris baru', () => {
  const baris: unknown[][] = [['Pekan']]
  const bersih = (b: unknown[]) => b.map(v => String(v).replace(/^'/, ''))
  const lembar: Record<string, object> = {
    'Kode Kelas': { getDataRange: () => ({ getDisplayValues: () => [['Kelas', 'Kode'], ['5', 'ABC234'], ['', '']] }) },
    '7 Kebiasaan': {
      getDataRange: () => ({ getDisplayValues: () => baris.map(bersih) }),
      appendRow: (b: unknown[]) => baris.push(b),
      getRange: (n: number) => ({ setValues: (v: unknown[][]) => (baris[n - 1] = v[0]!) })
    }
  }
  const skrip = runInNewContext(`${readFileSync('scripts/layanan-apps-script.gs', 'utf8')}\n;({ simpanRekap })`, {
    SpreadsheetApp: { flush: () => {}, openById: () => ({ getSheetByName: (n: string) => lembar[n] }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: { formatDate: () => '2027-01-09 08:00' }
  })
  const d = skemaRekap.parse(contoh())
  assert.equal(skrip.simpanRekap({ ...d, kode: 'SALAH1' }).kode, 'kelas')
  assert.equal(skrip.simpanRekap(d).kelas, '5')
  skrip.simpanRekap({ ...d, sah: 6 })
  assert.equal(baris.length, 2)
  assert.equal(baris[1]?.[11], 6)
  assert.equal(baris[1]?.length, 15)
  skrip.simpanRekap({ ...d, perangkat: 'zzzzz9' })
  assert.equal(baris.length, 3)
})
