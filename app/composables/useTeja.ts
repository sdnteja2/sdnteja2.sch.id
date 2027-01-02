export interface PesanTeja { dari: 'orang' | 'teja', teks: string, sumber?: { judul: string, url: string }[], galat?: boolean }

// Percakapan hanya ada di memori halaman; hilang saat situs ditutup
export const useTeja = () => {
  const terbuka = useState('teja-terbuka', () => false)
  const pesan = useState<PesanTeja[]>('teja-pesan', () => [])
  const menunggu = useState('teja-menunggu', () => false)
  const mood = useState<MoodTeja | undefined>('teja-mood', () => undefined)

  const tanya = async (teks: string) => {
    const pertanyaan = teks.trim()
    if (!pertanyaan || menunggu.value) return
    const riwayat = pesan.value.filter(p => !p.galat).slice(-6).map(({ dari, teks }) => ({ dari, teks }))
    pesan.value.push({ dari: 'orang', teks: pertanyaan })
    menunggu.value = true
    mood.value = 'berpikir'
    try {
      const { jawaban, sumber } = await $fetch<{ jawaban: string, sumber: { judul: string, url: string }[] }>('/api/teja', { method: 'POST', body: { pertanyaan, riwayat } })
      mood.value = 'menjawab'
      pesan.value.push({ dari: 'teja', teks: '' })
      const balasan = pesan.value.at(-1)!
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (const kata of jawaban.match(/\s*\S+/g) ?? []) {
          balasan.teks += kata
          await new Promise(lanjut => setTimeout(lanjut, 45))
        }
      }
      Object.assign(balasan, { teks: jawaban, sumber })
      mood.value = jawaban === TEJA_LUAR_TOPIK ? 'bingung' : 'senang'
    } catch (galat) {
      pesan.value.push({ dari: 'teja', teks: (galat as { data?: { statusMessage?: string } }).data?.statusMessage || 'Teja belum bisa menjawab. Coba lagi sebentar lagi', galat: true })
      mood.value = 'gagal'
    } finally {
      menunggu.value = false
      setTimeout(() => {
        if (!menunggu.value) mood.value = undefined
      }, 1800)
    }
  }

  return { terbuka, pesan, menunggu, mood, tanya }
}
