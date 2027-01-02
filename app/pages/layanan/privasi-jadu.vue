<script setup lang="ts">
// Diminta Google Play: https://sdnteja2.sch.id/layanan/privasi-jadu dipasang di listing dan di menu Pengaturan aplikasi Jadu
const title = 'Kebijakan Privasi Aplikasi Jadu'
const description = 'Data yang disimpan di HP, data yang dikirim, dan cara meminta penghapusan di aplikasi Android Jadu.'
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
defineOgImage('Sekolah', { page: 'Layanan', title, description })

const dikirim = [
  { nama: 'Pertanyaan untuk Jadu', isi: 'Teks pertanyaan Anda.', guna: 'Dijawab oleh AI di Cloudflare Workers AI. Kami tidak menyimpan pertanyaannya. Alamat IP diacak dan dipakai paling lama satu hari untuk membatasi jumlah pertanyaan.' },
  { nama: 'Aduan dan saran', isi: 'Jenis, siapa pengirimnya, dan isi laporan. Nama dan nomor WhatsApp boleh dikosongkan.', guna: 'Dibaca admin sekolah dan Kepala Sekolah untuk menindaklanjuti laporan. Disimpan di Google Spreadsheet sekolah yang tidak terbuka untuk umum.' },
  { nama: 'Rekap mingguan tujuh kebiasaan', isi: 'Kode kelas, nomor absen, jumlah hari tiap kebiasaan, dan kode acak HP. Nama anak tidak dikirim.', guna: 'Dipakai guru SDN Teja II memantau kebiasaan murid. Hanya terkirim bila orang tua setuju, memasukkan PIN, dan menekan Kirim.' }
]
</script>

<template>
  <div class="py-8 sm:py-12">
    <UContainer class="max-w-2xl space-y-8">
      <UBreadcrumb :items="[{ label: 'Home', to: '/' }, { label: 'Layanan', to: '/layanan' }, { label: 'Privasi Jadu' }]" />
      <div>
        <h1 class="text-3xl sm:text-4xl font-bold tracking-tight text-highlighted">
          {{ title }}
        </h1>
        <p class="text-muted mt-2">
          Berlaku mulai 3 Januari 2027
        </p>
      </div>
      <p>Jadu (dev.permadi.jadu) adalah aplikasi Android yang dibuat dan dikelola secara pribadi oleh Dinar Permadi. Jadu bukan aplikasi pemerintah. Aplikasinya tidak memakai akun, iklan, pelacak, atau pembelian.</p>

      <section class="space-y-3">
        <h2 class="text-2xl font-bold text-highlighted">
          Yang disimpan di HP
        </h2>
        <p>Nama panggilan anak, catatan kebiasaan dan puasa, PIN orang tua, kode kelas, nomor absen, laporan yang belum terkirim, dan nomor laporan yang sudah terkirim. Kalau pencadangan Google di HP Anda aktif, salinannya ikut tersimpan di akun Google Anda sendiri, bukan di tempat kami.</p>
      </section>

      <section class="space-y-3">
        <h2 class="text-2xl font-bold text-highlighted">
          Yang dikirim lewat internet
        </h2>
        <p>Data hanya terkirim saat Anda menekan tombol kirim. Semua pengiriman memakai sambungan terenkripsi (HTTPS) lewat server Cloudflare.</p>
        <dl class="divide-y divide-default border-y border-default">
          <div
            v-for="d in dikirim"
            :key="d.nama"
            class="py-4 space-y-1"
          >
            <dt class="font-semibold text-highlighted">
              {{ d.nama }}
            </dt>
            <dd>{{ d.isi }}</dd>
            <dd class="text-muted">
              {{ d.guna }}
            </dd>
          </div>
        </dl>
        <p>Aplikasi juga mengambil kabar terbaru dari sdnteja2.sch.id. Seperti saat membuka situs web, alamat IP HP Anda terlihat oleh Cloudflare. Kami tidak menjual data dan tidak membagikannya untuk iklan.</p>
      </section>

      <section class="space-y-3">
        <h2 class="text-2xl font-bold text-highlighted">
          Data anak
        </h2>
        <p>Jadu ditujukan untuk orang tua, wali, guru, dan warga. Catatan anak diisi bersama orang tua, dan rekapnya hanya bisa dikirim oleh orang tua dengan PIN. Jangan menulis nama lengkap, NISN, atau NIK anak di pertanyaan untuk Jadu.</p>
      </section>

      <section class="space-y-3">
        <h2 class="text-2xl font-bold text-highlighted">
          Menghapus data
        </h2>
        <p>Catatan di HP dihapus lewat menu Pengaturan di Jadu, atau dengan menghapus data aplikasi. Laporan dan rekap yang sudah terkirim disimpan selama masih diperlukan untuk menindaklanjutinya. Anda bisa meminta penghapusannya kapan saja dengan menyebutkan nomor laporan, atau kelas, nomor absen, dan pekannya.</p>
      </section>

      <section class="space-y-3">
        <h2 class="text-2xl font-bold text-highlighted">
          Kontak
        </h2>
        <p>
          Kirim pertanyaan atau permintaan penghapusan ke
          <ULink
            to="mailto:dinarpermadi07@gmail.com"
            class="text-primary underline"
          >dinarpermadi07@gmail.com</ULink>
          atau lewat
          <ULink
            to="/layanan/aduan"
            class="text-primary underline"
          >Aduan dan Saran</ULink>.
          Kalau kebijakan ini berubah, tanggal di atas ikut diperbarui.
        </p>
      </section>
    </UContainer>
  </div>
</template>
