/**
 * Penerima data SPMB SDN Teja II. Ditempel di spreadsheet SPMB: Ekstensi > Apps Script.
 * Cara pasang ada di docs/log/2026-12-28-spmb.md. Kunci dibuat oleh pasang(), jangan ditulis di berkas ini.
 */
var KOLOM = ['Nomor', 'Tahun Ajaran', 'Waktu Daftar', 'Nama Anak', 'L/P', 'Tanggal Lahir', 'Usia 1 Juli', 'Jalur',
  'Asal TK', 'Orang Tua/Wali', 'Hubungan', 'WhatsApp', 'Alamat']

/** Jalankan sekali dari editor. Aman diulang: data dan kunci yang sudah ada tidak berubah. */
function pasang() {
  var berkas = SpreadsheetApp.getActiveSpreadsheet()
  berkas.setSpreadsheetTimeZone('Asia/Jakarta')
  if (!berkas.getSheetByName('Pendaftar')) {
    var lembar = berkas.insertSheet('Pendaftar')
    lembar.appendRow(KOLOM)
    lembar.setFrozenRows(1)
    lembar.getRange(1, 1, 1, KOLOM.length).setFontWeight('bold')
  }
  if (!berkas.getSheetByName('Pengaturan')) {
    var atur = berkas.insertSheet('Pengaturan')
    atur.getRange(1, 1, 3, 2).setValues([['Tahun Ajaran', '\'2027/2028'], ['Tanggal Buka', ''], ['Tanggal Tutup', '']])
    atur.getRange(2, 2, 2, 1).setNumberFormat('yyyy-mm-dd')
    atur.getRange(5, 1).setValue('Isi kedua tanggal untuk membuka formulir di situs. Kosongkan untuk menutup.')
  }
  var simpanan = PropertiesService.getScriptProperties()
  if (!simpanan.getProperty('KUNCI')) simpanan.setProperty('KUNCI', Utilities.getUuid() + Utilities.getUuid())
  console.log('Salin kunci ini ke Cloudflare (NUXT_SPMB_KUNCI): ' + simpanan.getProperty('KUNCI'))
}

function doPost(e) {
  var hasil
  try {
    var isi = JSON.parse(e.postData.contents)
    var kunci = PropertiesService.getScriptProperties().getProperty('KUNCI')
    if (!kunci || isi.kunci !== kunci) hasil = { ok: false, kode: 'kunci' }
    else if (isi.aksi === 'status') hasil = Object.assign({ ok: true }, bacaPengaturan())
    else if (isi.aksi === 'daftar') hasil = daftar(isi.data)
    else hasil = { ok: false, kode: 'aksi' }
  } catch (galat) {
    console.error(galat)
    hasil = { ok: false, kode: 'galat' }
  }
  return ContentService.createTextOutput(JSON.stringify(hasil)).setMimeType(ContentService.MimeType.JSON)
}

function bacaPengaturan() {
  var nilai = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Pengaturan').getRange(1, 2, 3, 1).getValues()
  return { tahun: String(nilai[0][0]).trim(), buka: tanggal(nilai[1][0]), tutup: tanggal(nilai[2][0]) }
}

/** Sel tanggal menjadi 'YYYY-MM-DD'; kosong atau bukan tanggal menjadi null, artinya formulir tertutup. */
function tanggal(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, 'Asia/Jakarta', 'yyyy-MM-dd')
  return /^\d{4}-\d{2}-\d{2}$/.test(String(v).trim()) ? String(v).trim() : null
}

function daftar(d) {
  var gembok = LockService.getScriptLock()
  gembok.waitLock(15000)
  try {
    var p = bacaPengaturan()
    var kini = new Date()
    var hari = Utilities.formatDate(kini, 'Asia/Jakarta', 'yyyy-MM-dd')
    if (!p.buka || !p.tutup || hari < p.buka || hari > p.tutup) return { ok: false, kode: 'tutup' }

    var lembar = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Pendaftar')
    // Dikirim dua kali (mis. koneksi putus): kembalikan nomor yang sama, jangan menambah baris
    var sama = lembar.getDataRange().getDisplayValues().filter(function (b) {
      return b[1] === p.tahun && b[3].toLowerCase() === d.nama.toLowerCase() && b[5] === d.tanggalLahir && b[11] === d.wa
    })[0]
    if (sama) return { ok: true, nomor: sama[0], tahun: p.tahun }

    // Penghitung disimpan terpisah, jadi nomor tidak dipakai ulang walau ada baris yang dihapus
    var simpanan = PropertiesService.getScriptProperties()
    var awal = p.tahun.slice(0, 4)
    var urut = Number(simpanan.getProperty('URUT_' + awal) || 0) + 1
    simpanan.setProperty('URUT_' + awal, String(urut))
    var nomor = 'SPMB-' + awal + '-' + ('000' + urut).slice(-4)

    // Tanda petik di depan memaksa isian menjadi teks: nol di nomor WA tetap ada, "=..." tidak menjadi rumus
    lembar.appendRow([nomor, p.tahun, Utilities.formatDate(kini, 'Asia/Jakarta', 'yyyy-MM-dd HH:mm'), d.nama, d.jenisKelamin,
      d.tanggalLahir, usia(d.tanggalLahir, awal), d.jalur, d.asalTk, d.namaWali, d.hubungan, d.wa, d.alamat]
      .map(function (v) { return v ? '\'' + v : '' }))
    SpreadsheetApp.flush()
    return { ok: true, nomor: nomor, tahun: p.tahun }
  } finally {
    gembok.releaseLock()
  }
}

function usia(lahir, tahunAwal) {
  var b = lahir.split('-').map(Number)
  var bulan = (Number(tahunAwal) - b[0]) * 12 + 7 - b[1] - (b[2] > 1 ? 1 : 0)
  return Math.floor(bulan / 12) + ' tahun ' + (((bulan % 12) + 12) % 12) + ' bulan'
}
