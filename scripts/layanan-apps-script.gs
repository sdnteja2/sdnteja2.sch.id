/**
 * Penerima SPMB dan aduan SDN Teja II, satu spreadsheet dengan lembar berbeda.
 * Dipasang sebagai proyek tersendiri di script.google.com, terpisah dari skrip verifikasi surat.
 * Cara pasang ada di docs/log/2027-01-02-layanan-aduan.md. ID spreadsheet dan kunci jangan ditulis di repo.
 */
var ID_SPREADSHEET = 'GANTI_DENGAN_ID_SPREADSHEET'
var KOLOM = {
  Pendaftar: ['Nomor', 'Tahun Ajaran', 'Waktu Daftar', 'Nama Anak', 'L/P', 'Tanggal Lahir', 'Usia 1 Juli', 'Jalur',
    'Asal TK', 'Orang Tua/Wali', 'Hubungan', 'WhatsApp', 'Alamat', 'Persetujuan'],
  Aduan: ['Nomor', 'Waktu', 'Jenis', 'Pengirim', 'Isi', 'Nama', 'WhatsApp', 'Status', 'Tindak Lanjut'],
  'Kode Kelas': ['Kelas', 'Kode'],
  '7 Kebiasaan': ['Pekan (Senin)', 'Kelas', 'No. Absen', 'Bangun Pagi', 'Beribadah', 'Berolahraga', 'Makan Sehat',
    'Gemar Belajar', 'Bermasyarakat', 'Tidur Cepat', 'Hari Terisi', 'Hari Disahkan', 'Waktu Kirim', 'Perangkat', 'Persetujuan']
}
var SITUS = 'https://sdnteja2.sch.id'
/** Lembar yang disalin ke situs; perubahan di lembar lain tidak memicu apa pun. */
var LEMBAR_SITUS = ['TTDE', 'PRESTASI', 'Pengaturan SPMB', 'PROFIL GURU', 'ALUMNI', 'NILAI RAPOR', 'DANA BOS', 'VIDEO', 'RISET']
var STATUS_ADUAN = ['Baru', 'Diteruskan ke Kepala Sekolah', 'Ditangani', 'Selesai']

function bukaBerkas() {
  return SpreadsheetApp.openById(ID_SPREADSHEET)
}

/** Jalankan sekali dari editor. Aman diulang: hanya menambah lembar yang belum ada, lembar lain tidak disentuh. */
function pasang() {
  var berkas = bukaBerkas()
  Object.keys(KOLOM).forEach(function (nama) {
    if (berkas.getSheetByName(nama)) return
    var lembar = berkas.insertSheet(nama, berkas.getNumSheets())
    lembar.appendRow(KOLOM[nama])
    lembar.setFrozenRows(1)
    lembar.getRange(1, 1, 1, KOLOM[nama].length).setFontWeight('bold')
    if (nama === 'Aduan') {
      lembar.setColumnWidth(5, 420)
      lembar.getRange('E:E').setWrap(true)
      lembar.getRange('H2:H').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS_ADUAN).build())
    }
  })
  if (!berkas.getSheetByName('Pengaturan SPMB')) {
    var atur = berkas.insertSheet('Pengaturan SPMB', berkas.getNumSheets())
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
    else if (isi.aksi === 'prestasi') hasil = { ok: true, prestasi: bacaPrestasi() }
    else if (isi.aksi === 'rekap') hasil = simpanRekap(isi.data)
    else if (isi.aksi === 'aduan') hasil = simpanAduan(isi.data)
    else hasil = { ok: false, kode: 'aksi' }
  } catch (galat) {
    console.error(galat)
    hasil = { ok: false, kode: 'galat' }
  }
  return ContentService.createTextOutput(JSON.stringify(hasil)).setMimeType(ContentService.MimeType.JSON)
}

function bacaPengaturan() {
  var berkas = bukaBerkas()
  var nilai = berkas.getSheetByName('Pengaturan SPMB').getRange(1, 2, 3, 1).getValues()
  var zona = berkas.getSpreadsheetTimeZone()
  return { tahun: String(nilai[0][0]).trim(), buka: tanggal(nilai[1][0], zona), tutup: tanggal(nilai[2][0], zona) }
}

/** Sel tanggal menjadi 'YYYY-MM-DD'; kosong atau bukan tanggal menjadi null, artinya formulir tertutup. */
function tanggal(v, zona) {
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, zona, 'yyyy-MM-dd')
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

    var lembar = bukaBerkas().getSheetByName('Pendaftar')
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
      d.tanggalLahir, usia(d.tanggalLahir, awal), d.jalur, d.asalTk, d.namaWali, d.hubungan, d.wa, d.alamat, d.persetujuan]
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

/** Hanya baris yang dicentang Tampil di Situs. Nama peserta tidak pernah keluar tanpa centang Nama Boleh Tampil. */
function bacaPrestasi() {
  var isi = bukaBerkas().getSheetByName('PRESTASI').getDataRange().getValues()
  var kolom = isi.shift()
  return isi.map(function (b) {
    return function (nama) { return b[kolom.indexOf(nama)] }
  }).filter(function (b) { return b('Tampil di Situs') === true && b('Lomba') }).map(function (b) {
    return {
      tahun: Number(b('Tahun')), lomba: String(b('Lomba')), bidang: String(b('Bidang')), tingkat: String(b('Tingkat')),
      peringkat: String(b('Peringkat')), jenis: String(b('Jenis')), penyelenggara: String(b('Penyelenggara')),
      foto: String(b('Link Foto')), peserta: b('Nama Boleh Tampil') === true ? String(b('Peserta')) : ''
    }
  }).sort(function (a, b) { return b.tahun - a.tahun })
}

/** Rekap mingguan 7 kebiasaan. Dikirim ulang dari HP yang sama berarti memperbarui; dari HP lain menjadi baris baru supaya guru melihatnya. */
function simpanRekap(d) {
  var gembok = LockService.getScriptLock()
  gembok.waitLock(15000)
  try {
    var berkas = bukaBerkas()
    var kelas = berkas.getSheetByName('Kode Kelas').getDataRange().getDisplayValues().slice(1)
      .filter(function (b) { return b[0] && b[1].trim().toUpperCase() === d.kode })[0]
    if (!kelas) return { ok: false, kode: 'kelas' }
    var lembar = berkas.getSheetByName('7 Kebiasaan')
    var isi = ['\'' + d.pekan, '\'' + kelas[0], d.absen].concat(d.kebiasaan, [d.terisi, d.sah,
      '\'' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm'), '\'' + d.perangkat, 'Disetujui orang tua di aplikasi'])
    var lama = lembar.getDataRange().getDisplayValues().findIndex(function (b) {
      return b[0] === d.pekan && b[1] === kelas[0] && b[2] === String(d.absen) && b[13] === d.perangkat
    })
    if (lama > 0) lembar.getRange(lama + 1, 1, 1, isi.length).setValues([isi])
    else lembar.appendRow(isi)
    SpreadsheetApp.flush()
    return { ok: true, kelas: kelas[0] }
  } finally {
    gembok.releaseLock()
  }
}

/** Setiap baris menjadi fungsi pembaca: b('Nama Kolom'). */
function bacaLembar(lembar) {
  var isi = lembar.getDataRange().getDisplayValues()
  var kolom = isi.shift()
  return isi.map(function (b) {
    return function (nama) { return b[kolom.indexOf(nama)].trim() }
  })
}

/** Link selain https dibuang. Link berbagi Google Drive diubah menjadi alamat gambarnya. */
function tautan(v) {
  var drive = v.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/)
  return drive ? 'https://lh3.googleusercontent.com/d/' + drive[1] + '=w400' : /^https:\/\/\S+$/.test(v) ? v : ''
}

function bacaGuru() {
  return bacaLembar(bukaBerkas().getSheetByName('PROFIL GURU')).filter(function (b) {
    return b('Tampil di Situs') === 'TRUE' && b('Nama')
  }).map(function (b) {
    var socials = {}
    ;['Instagram', 'Facebook', 'TikTok', 'YouTube'].forEach(function (s) {
      if (tautan(b(s))) socials[s.toLowerCase()] = tautan(b(s))
    })
    return {
      name: b('Nama'), role: b('Jabatan'), category: b('Kategori'), tugas: b('Tugas'), pendidikan: b('Pendidikan'),
      sertifikasi: b('Sertifikasi') === 'TRUE', foto: tautan(b('Link Foto')), socials: socials
    }
  })
}

function bacaAlumni() {
  return bacaLembar(bukaBerkas().getSheetByName('ALUMNI')).filter(function (b) {
    return b('Tampil di Situs') === 'TRUE' && b('Nama')
  }).map(function (b) {
    return {
      nama: b('Nama'), jabatan: b('Jabatan'), instansi: b('Instansi'), angkatan: b('Angkatan'),
      kutipan: b('Kutipan'), foto: tautan(b('Link Foto'))
    }
  })
}

/** Hanya angka per kelas, tanpa data murid. DATA BAGIAN menghitungnya dari MASTER; perubahan MASTER terkirim paling lama 1 jam. */
function bacaSiswa() {
  var romawi = ['I', 'II', 'III', 'IV', 'V', 'VI']
  var guru = bacaGuru()
  return bacaLembar(bukaBerkas().getSheetByName('DATA BAGIAN')).filter(function (b) { return /^KELAS [1-6]$/.test(b('KELAS')) }).map(function (b) {
    var kelas = 'Kelas ' + romawi[b('KELAS').slice(-1) - 1]
    var wali = guru.filter(function (g) { return g.role === 'Guru ' + kelas })[0]
    return { rombel: kelas, male: Number(b('L')), female: Number(b('P')), total: Number(b('JML')), wali: wali ? wali.name : '-' }
  })
}

/**
 * NILAI RAPOR ditempel utuh dari ekspor NILAPOR: Tampil, Semester, Kelas, NISN, Nama, Peringkat,
 * Jumlah Siswa, lalu satu kolom per mapel.
 * Nilai hanya terkirim bila Tampil = TRUE dan muridnya masih ada di MASTER
 * (NISN dan tanggal lahirnya menjadi kunci pembuka).
 */
function bacaNilai() {
  var isi = bukaBerkas().getSheetByName('NILAI RAPOR').getDataRange().getDisplayValues()
  var mapel = isi.shift().slice(7)
  var rapor = {}
  isi.forEach(function (b) {
    if (b[0] !== 'TRUE' || !b[3]) return
    (rapor[b[3]] = rapor[b[3]] || []).unshift({ semester: b[1], kelas: b[2], peringkat: b[5], siswa: b[6], mapel: mapel.map(function (nama, i) {
      return { nama: nama, nilai: b[i + 7] }
    }).filter(function (m) { return m.nama && m.nilai }) })
  })
  return bacaLembar(bukaBerkas().getSheetByName('MASTER')).filter(function (b) {
    return rapor[b('NISN')] && /^\d{10}$/.test(b('NISN')) && /^\d{4}-\d{2}-\d{2}$/.test(b('TGL LHR'))
  }).map(function (b) {
    return { jenis: 'nilai', kunci: b('NISN'), isi: { nama: b('Nama'), lahir: b('TGL LHR'), rapor: rapor[b('NISN')] } }
  }).concat(rapor['0000000001'] ? [ // Murid contoh untuk mencoba halaman; hilang sendiri kalau barisnya dihapus dari lembar
    { jenis: 'nilai', kunci: '0000000001', isi: { nama: 'Andi Contoh', lahir: '2015-03-02', rapor: rapor['0000000001'] } }
  ] : [])
}

/** Satu baris satu bulan, angkanya sama dengan Laporan Bulanan Dinas di SiLajur. Tahun terbaru di depan. */
function bacaBos() {
  // "Rp22.030.000,00" menjadi 22030000
  var angka = function (v) { return Number(v.replace(/,\d{1,2}$/, '').replace(/\D/g, '')) }
  var tahun = {}
  bacaLembar(bukaBerkas().getSheetByName('DANA BOS')).forEach(function (b) {
    if (b('Tampil di Situs') !== 'TRUE' || !/^\d{4}$/.test(b('Tahun')) || !b('Bulan')) return
    var t = tahun[b('Tahun')] = tahun[b('Tahun')] || { tahun: b('Tahun'), pagu: 0, bulan: [] }
    t.pagu = Math.max(t.pagu, angka(b('Pagu Setahun')))
    t.bulan.push({
      bulan: b('Bulan'), terima: angka(b('Penerimaan')), barang: angka(b('Barang dan Jasa')),
      mesin: angka(b('Peralatan dan Mesin')), aset: angka(b('Aset Tetap Lainnya')), saldo: angka(b('Saldo Akhir'))
    })
  })
  return Object.keys(tahun).sort().reverse().map(function (t) { return tahun[t] })
}

/** Video pelajaran yang dicentang. Link YouTube bentuk apa pun diterima; yang bukan YouTube dilewati. Video yang sama hanya tampil sekali: baris teratas yang dipakai. */
function bacaVideo() {
  var sudah = {}
  return bacaLembar(bukaBerkas().getSheetByName('VIDEO')).map(function (b) {
    var id = b('Link').match(/^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:\S*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/)
    return b('Tampil di Situs') === 'TRUE' && /^[1-6]$/.test(b('Kelas')) && b('Pelajaran') && b('Judul') && id ? {
      title: b('Judul'), idVideo: id[1], link: 'https://www.youtube.com/watch?v=' + id[1], kelas: b('Kelas'), pelajaran: b('Pelajaran')
    } : null
  }).filter(function (v) { return v && !sudah[v.idVideo] && (sudah[v.idVideo] = true) })
}

/** Hasil penelitian yang dicentang. Link yang sama hanya tampil sekali. */
function bacaRiset() {
  var sudah = {}
  return bacaLembar(bukaBerkas().getSheetByName('RISET')).filter(function (b) {
    var link = b('Link')
    return b('Tampil di Situs') === 'TRUE' && b('Judul') && /^https:\/\/\S+$/.test(link) && !sudah[link] && (sudah[link] = true)
  }).map(function (b) {
    return {
      topik: b('Topik'), judul: b('Judul'), penulis: b('Penulis'), tahun: Number(b('Tahun')),
      jurnal: b('Jurnal'), link: b('Link'), dikutip: Number(b('Dikutip').replace(/\D/g, ''))
    }
  })
}

/** Hanya surat yang dicentang GENERATE dan sudah punya SLUG. */
function bacaSurat() {
  return bacaLembar(bukaBerkas().getSheetByName('TTDE')).filter(function (b) { return b('GENERATE') === 'TRUE' && /^[\w-]{8,64}$/.test(b('SLUG')) }).map(function (b) {
    return { jenis: 'surat', kunci: b('SLUG'), isi: {
      no_surat: b('NO SURAT'), perihal: b('PERIHAL'), tanggal: b('TANGGAL'),
      penandatangan: b('PENANDATANGAN'), jabatan: b('JABATAN'), url: b('URL')
    } }
  })
}

/** Mengirim seluruh isi yang boleh tampil. Yang tidak ada di kiriman ini dihapus dari D1. */
function sinkron() {
  var gembok = LockService.getScriptLock()
  gembok.waitLock(30000)
  try {
    var baris = bacaSurat().concat(bacaNilai(), [
      { jenis: 'prestasi', kunci: 'semua', isi: bacaPrestasi() },
      { jenis: 'spmb', kunci: 'pengaturan', isi: bacaPengaturan() },
      { jenis: 'guru', kunci: 'semua', isi: bacaGuru() },
      { jenis: 'alumni', kunci: 'semua', isi: bacaAlumni() },
      { jenis: 'siswa', kunci: 'semua', isi: bacaSiswa() },
      { jenis: 'bos', kunci: 'semua', isi: bacaBos() },
      { jenis: 'video', kunci: 'semua', isi: bacaVideo() },
      { jenis: 'riset', kunci: 'semua', isi: bacaRiset() }
    ])
    var balasan = UrlFetchApp.fetch(SITUS + '/api/sinkron', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ kunci: PropertiesService.getScriptProperties().getProperty('KUNCI'), baris: baris })
    })
    console.log(balasan.getContentText())
  } finally {
    gembok.releaseLock()
  }
}

/** onEdit memberi tahu lembarnya; onChange dipakai untuk baris yang dihapus atau dipindah. */
function saatDiubah(e) {
  if (e.range ? LEMBAR_SITUS.indexOf(e.range.getSheet().getName()) < 0 : e.changeType === 'EDIT' || e.changeType === 'FORMAT') return
  // Skrip surat menulis SLUG sesaat setelah kotak dicentang
  Utilities.sleep(3000)
  sinkron()
}

/** Jalankan sekali dari editor. Aman diulang: pemicu lama diganti. */
function pasangPemicu() {
  ScriptApp.getProjectTriggers().forEach(function (p) { ScriptApp.deleteTrigger(p) })
  ScriptApp.newTrigger('saatDiubah').forSpreadsheet(ID_SPREADSHEET).onEdit().create()
  ScriptApp.newTrigger('saatDiubah').forSpreadsheet(ID_SPREADSHEET).onChange().create()
  ScriptApp.newTrigger('sinkron').timeBased().everyHours(1).create()
  sinkron()
}

function simpanAduan(d) {
  var nomor
  var gembok = LockService.getScriptLock()
  gembok.waitLock(15000)
  try {
    var simpanan = PropertiesService.getScriptProperties()
    var urut = Number(simpanan.getProperty('URUT_ADUAN') || 0) + 1
    simpanan.setProperty('URUT_ADUAN', String(urut))
    nomor = 'ADU-' + ('000' + urut).slice(-4)
    // Tanda petik di depan memaksa isian menjadi teks: "=..." tidak menjadi rumus
    bukaBerkas().getSheetByName('Aduan').appendRow(
      [nomor, Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm'), d.jenis, d.pengirim, d.isi, d.nama, d.wa, 'Baru']
        .map(function (v) { return v ? '\'' + v : '' }))
    SpreadsheetApp.flush()
  } finally {
    gembok.releaseLock()
  }
  // Isi aduan sengaja tidak ikut di email. Email yang gagal tidak boleh membatalkan aduan yang sudah tersimpan.
  try {
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Masuk ' + nomor + ' di situs sekolah',
      'Ada ' + d.jenis.toLowerCase() + ' baru. Buka spreadsheet untuk membacanya:\n' + bukaBerkas().getUrl())
  } catch (galat) {
    console.error(galat)
  }
  return { ok: true, nomor: nomor }
}
