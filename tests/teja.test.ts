import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TEJA_LUAR_TOPIK, bacaJawaban, cariPotongan, potongHalaman } from '../shared/utils/teja'

const md = '---\ntitle: "SPMB | SDN Teja II"\n---\n> Index of every page on this site: [llms.txt](x)\n\n# **Penerimaan Murid Baru**\n\nPendaftaran [murid baru](https://a.b) kelas satu dibuka sesuai jadwal kabupaten.\n\n```json\n{"rahasia":1}\n```\n\n## **Syarat**\n\n<dl><dt>**Usia**</dt><dd>Enam tahun boleh mendaftar, tujuh tahun diprioritaskan.</dd></dl>\n'

test('halaman dipotong per judul tanpa sisa markdown', () => {
  const p = potongHalaman(md, '/spmb')
  assert.equal(p.length, 2)
  assert.equal(p[0]!.judul, 'SPMB')
  assert.doesNotMatch(JSON.stringify(p), /rahasia|\*\*|<dt>|https:|Index of/)
  assert.match(p[1]!.isi, /Usia ?\. ?Enam tahun/)
})

test('pencarian menemukan halaman yang tepat, kata umum diabaikan', () => {
  const semua = [...potongHalaman(md, '/spmb'), { judul: 'Guru', url: '/data/guru', isi: 'Kepala sekolah dan guru kelas.' }]
  assert.equal(cariPotongan(semua, 'berapa usia masuk PPDB?')[0]!.url, '/spmb')
  assert.equal(cariPotongan(semua, 'apa itu sekolah?').length, 0)
})

test('jawaban tanpa sumber ditolak', () => {
  const p = potongHalaman(md, '/spmb')
  assert.deepEqual(bacaJawaban('Usia 6 tahun boleh.\nSUMBER: 1, 2', p), { jawaban: 'Usia 6 tahun boleh.', sumber: [{ judul: 'SPMB', url: '/spmb' }] })
  for (const m of ['TIDAK_ADA', 'Ibu kota Prancis adalah Paris.', 'Jawab bebas\nSUMBER: 99', '']) assert.equal(bacaJawaban(m, p).jawaban, TEJA_LUAR_TOPIK)
})
