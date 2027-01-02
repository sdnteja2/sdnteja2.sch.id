import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { Database } from 'bun:sqlite'
import { SQL_SALINAN } from '../server/utils/salinan'

const KOLOM = ['NO', 'NO SURAT', 'PERIHAL', 'TANGGAL', 'PENANDATANGAN', 'JABATAN', 'URL', 'QR', 'SLUG', '', 'GENERATE']
const surat = (slug: string, centang: string) => ['1', `no-${slug}`, 'O\'Hal', '19/07/2025', 'A', 'B', 'u', '', slug, '', centang]

const GURU = ['Nama', 'Jabatan', 'Kategori', 'Tugas', 'Pendidikan', 'Sertifikasi', 'Link Foto', 'Instagram', 'Facebook', 'TikTok', 'YouTube', 'Tampil di Situs']

const skrip = (ttde: string[][], guru: string[][] = [], nilai: string[][] = [], bos: string[][] = [], video: string[][] = [], riset: string[][] = []) => {
  const kirim: string[] = []
  const lembar: Record<string, unknown[][]> = { 'TTDE': [KOLOM, ...ttde], 'PRESTASI': [['Lomba', 'Tampil di Situs']], 'Pengaturan SPMB': [['2027/2028'], [''], ['']], 'PROFIL GURU': [GURU, ...guru], 'NILAI RAPOR': [['Tampil', 'Semester', 'Kelas', 'NISN', 'Nama', 'Peringkat', 'Jumlah Siswa', 'Matematika', 'IPAS'], ...nilai], 'MASTER': [['No', 'Nama', 'NISN', 'TGL LHR'], ['1', 'Andi', '0100000001', '2015-03-02'], ['2', 'Budi', '0000000002', '2015-04-05'], ['3', 'Cici', '', '2015-04-06']], 'DANA BOS': [['Tampil di Situs', 'Tahun', 'Bulan', 'Pagu Setahun', 'Penerimaan', 'Barang dan Jasa', 'Peralatan dan Mesin', 'Aset Tetap Lainnya', 'Saldo Akhir'], ...bos], 'VIDEO': [['Tampil di Situs', 'Kelas', 'Pelajaran', 'Judul', 'Link'], ...video], 'RISET': [['Tampil di Situs', 'Topik', 'Judul', 'Penulis', 'Tahun', 'Jurnal', 'Link', 'Dikutip'], ...riset], 'DATA BAGIAN': [['KELAS', 'L', 'P', 'JML', '', 'USIA', 'JML'], ['KELAS 1', '13', '9', '22', '', 'UMUR 6', '4'], ['KELAS 2', '7', '10', '17', '', '', ''], ['JUMLAH', '20', '19', '39', '', '', '']], 'ALUMNI': [['Nama', 'Jabatan', 'Instansi', 'Angkatan', 'Kutipan', 'Link Foto', 'Tampil di Situs'], ['Pak C', 'Kades', '', '', '', '', 'TRUE'], ['Pak D', '', '', '', '', '', 'FALSE']] }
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

test('profil guru: hanya yang dicentang, link selain https dibuang, foto Drive diubah', () => {
  const s = skrip([], [
    ['Bu A', 'Guru Kelas I', 'Guru Kelas', 'T', 'S1', 'TRUE', 'https://drive.google.com/file/d/abc-1_X/view?usp=sharing', 'https://instagram.com/a', 'javascript:alert(1)', '@a', '', 'TRUE'],
    ['Bu B', '', '', '', '', 'FALSE', '', '', '', '', '', 'FALSE']
  ])
  s.sinkron()
  assert.deepEqual(JSON.parse(s.kirim[0]!).baris.find((b: { jenis: string }) => b.jenis === 'siswa').isi, [
    { rombel: 'Kelas I', male: 13, female: 9, total: 22, wali: 'Bu A' },
    { rombel: 'Kelas II', male: 7, female: 10, total: 17, wali: '-' }
  ])
  assert.deepEqual(JSON.parse(s.kirim[0]!).baris.find((b: { jenis: string }) => b.jenis === 'alumni').isi.map((a: { nama: string }) => a.nama), ['Pak C'])
  assert.deepEqual(JSON.parse(s.kirim[0]!).baris.find((b: { jenis: string }) => b.jenis === 'guru').isi, [{
    name: 'Bu A', role: 'Guru Kelas I', category: 'Guru Kelas', tugas: 'T', pendidikan: 'S1', sertifikasi: true,
    foto: 'https://lh3.googleusercontent.com/d/abc-1_X=w400', socials: { instagram: 'https://instagram.com/a' }
  }])
})

test('nilai rapor: hanya yang dibagikan dan muridnya ada di MASTER, semester terbaru di depan', () => {
  const s = skrip([], [], [
    ['TRUE', 'Ganjil 2026/2027', 'Kelas 5', '0100000001', 'Andi', '3', '14', '85', ''],
    ['TRUE', 'Genap 2026/2027', 'Kelas 5', '0100000001', 'Andi', '1', '14', '88', '90'],
    ['FALSE', 'Genap 2026/2027', 'Kelas 5', '0000000002', 'Budi', '2', '14', '70', '71'],
    ['TRUE', 'Genap 2026/2027', 'Kelas 5', '0000000009', 'Cici', '2', '14', '70', '71']
  ])
  s.sinkron()
  assert.deepEqual(JSON.parse(s.kirim[0]!).baris.filter((b: { jenis: string }) => b.jenis === 'nilai'), [{
    jenis: 'nilai', kunci: '0100000001', isi: { nama: 'Andi', lahir: '2015-03-02', rapor: [
      { semester: 'Genap 2026/2027', kelas: 'Kelas 5', peringkat: '1', siswa: '14', mapel: [{ nama: 'Matematika', nilai: '88' }, { nama: 'IPAS', nilai: '90' }] },
      { semester: 'Ganjil 2026/2027', kelas: 'Kelas 5', peringkat: '3', siswa: '14', mapel: [{ nama: 'Matematika', nilai: '85' }] }
    ] }
  }])
})

test('murid contoh terkirim selama barisnya ada, walau tidak ada di MASTER', () => {
  const s = skrip([], [], [['TRUE', 'Genap 2026/2027', 'Kelas 5', '0000000001', 'Andi Contoh', '1', '20', '88', '90']])
  s.sinkron()
  const nilai = JSON.parse(s.kirim[0]!).baris.filter((b: { jenis: string }) => b.jenis === 'nilai')
  assert.deepEqual(nilai.map((n: { kunci: string, isi: { nama: string } }) => [n.kunci, n.isi.nama]), [['0000000001', 'Andi Contoh']])
})

test('dana BOS: hanya bulan yang dicentang, angka berformat terbaca, tahun terbaru di depan', () => {
  const s = skrip([], [], [], [
    ['TRUE', '2025', 'Januari', '98.440.000', '49.220.000', '0', '', '0', '49.220.000'],
    ['TRUE', '2026', 'Februari', 'Rp100.280.000,00', '', '11.991.050', '2860000', '', '35.288.950'],
    ['FALSE', '2026', 'Maret', '100.280.000', '', '1.000', '', '', ''],
    ['TRUE', '', '', '', '', '', '', '', '']
  ])
  s.sinkron()
  assert.deepEqual(JSON.parse(s.kirim[0]!).baris.find((b: { jenis: string }) => b.jenis === 'bos').isi, [
    { tahun: '2026', pagu: 100280000, bulan: [{ bulan: 'Februari', terima: 0, barang: 11991050, mesin: 2860000, aset: 0, saldo: 35288950 }] },
    { tahun: '2025', pagu: 98440000, bulan: [{ bulan: 'Januari', terima: 49220000, barang: 0, mesin: 0, aset: 0, saldo: 49220000 }] }
  ])
})

test('video: hanya yang dicentang dan linknya YouTube, video yang sama tidak tampil dua kali', () => {
  const s = skrip([], [], [], [], [
    ['TRUE', '4', 'IPAS', 'A', 'https://youtu.be/-THEXFqIrEE?si=x'],
    ['TRUE', '5', 'PAI', 'B', 'https://m.youtube.com/watch?app=desktop&v=mx_x9i66aEg&t=3s'],
    ['FALSE', '4', 'IPAS', 'C', 'https://youtu.be/-THEXFqIrEE'],
    ['TRUE', '4', 'IPAS', 'D', 'https://contoh.id/watch?v=mx_x9i66aEg'],
    ['TRUE', '', 'IPAS', 'E', 'https://youtu.be/-THEXFqIrEE'],
    ['TRUE', '6', 'PJOK', 'F', 'https://www.youtube.com/watch?v=-THEXFqIrEE']
  ])
  s.sinkron()
  assert.deepEqual(JSON.parse(s.kirim[0]!).baris.find((b: { jenis: string }) => b.jenis === 'video').isi, [
    { title: 'A', idVideo: '-THEXFqIrEE', link: 'https://www.youtube.com/watch?v=-THEXFqIrEE', kelas: '4', pelajaran: 'IPAS' },
    { title: 'B', idVideo: 'mx_x9i66aEg', link: 'https://www.youtube.com/watch?v=mx_x9i66aEg', kelas: '5', pelajaran: 'PAI' }
  ])
})

test('riset: hanya yang dicentang dan berlink https, link yang sama tidak dua kali', () => {
  const s = skrip([], [], [], [], [], [
    ['TRUE', 'IPAS', 'A', 'P', '2024', 'J', 'https://doi.org/1', '1.234'],
    ['TRUE', 'PAI', 'B', 'P', '2024', 'J', 'https://doi.org/1', '5'],
    ['FALSE', 'PAI', 'C', 'P', '2024', 'J', 'https://doi.org/2', '5'],
    ['TRUE', 'PAI', 'D', 'P', '2024', 'J', 'javascript:alert(1)', '5']
  ])
  s.sinkron()
  assert.deepEqual(JSON.parse(s.kirim[0]!).baris.find((b: { jenis: string }) => b.jenis === 'riset').isi, [
    { topik: 'IPAS', judul: 'A', penulis: 'P', tahun: 2024, jurnal: 'J', link: 'https://doi.org/1', dikutip: 1234 }
  ])
})
