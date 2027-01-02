import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bersihkanHtml, halamanDariMarkdown } from '../scripts/halaman-aplikasi'

test('halaman aplikasi menyisakan isi dan membuang hiasan', () => {
  const h = halamanDariMarkdown('---\ntitle: "SPMB | SDN Teja II"\n---\n\n> Index of every page on this site: [llms.txt](x)\n\n# **Judul**\n\nBaca [syarat](https://sdnteja2.sch.id/spmb).\n\n<warning>\n\nTanpa tes.\n\n</warning>\n\n## Sitemap\n\nSee', '/spmb')
  assert.equal(h.judul, 'SPMB')
  assert.equal(h.html, '<p>Baca <a href="/spmb">syarat</a>.</p><aside><p>Tanpa tes.</p></aside>')
})
test('tag dan atribut berbahaya tidak lolos', () => {
  const h = bersihkanHtml('<script>x()</script><p onclick="x()">a</p><a href="javascript:x()">b</a><a href="//jahat.id">c</a><img src=x onerror=x()><table class="k"><tr><td align="left">d</td></tr></table>')
  assert.equal(h, '<p>a</p><a>b</a><a>c</a><table><tr><td>d</td></tr></table>')
})
test('tabel bergaris menjadi tabel HTML', () => {
  assert.equal(halamanDariMarkdown('| Kelas | **Total** |\n| --- | --- |\n| **I** | 22 |\n\nSelesai', '/x').html,
    '<table><tr><th>Kelas</th><th>Total</th></tr><tr><td>I</td><td>22</td></tr></table><p>Selesai</p>')
})
