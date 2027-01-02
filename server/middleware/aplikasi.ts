// Aplikasi Jadu memanggil beberapa alamat situs dari asalnya sendiri, jadi perlu izin lintas asal (CORS).
const ALAMAT = /^\/(api\/(jadu|layanan\/(aduan|rekap)|prestasi)$)/

export default defineEventHandler((event) => {
  if (!ALAMAT.test(event.path.split('?')[0]!)) return
  if (handleCors(event, {
    origin: ['https://jadu.permadi.dev', 'http://localhost:4600'],
    methods: ['GET', 'POST'],
    allowHeaders: ['content-type'],
    maxAge: '86400'
  })) return null
})
