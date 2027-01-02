const UMUR = 7 * 24 * 60 * 60 * 1000

/**
 * Data spreadsheet: simpanan di peramban pengunjung tampil seketika (paling lama 7 hari),
 * lalu jawaban server selalu menggantikannya. Jangan dipakai untuk data pribadi atau verifikasi surat.
 */
export const useSimpanan = <T extends object>(url: string) => {
  const kunci = `sdnteja2-data-${url}`
  const { data: terbaru, status, refresh } = useFetch<T>(url, { key: url, server: false, lazy: true })
  const simpanan = shallowRef<T>()
  const data = computed(() => (terbaru.value as T | undefined) ?? simpanan.value)

  onMounted(() => {
    try {
      const { waktu, isi } = JSON.parse(localStorage.getItem(kunci) ?? '{}')
      if (isi && Date.now() - waktu < UMUR) simpanan.value = isi
    } catch { /* simpanan rusak atau diblokir: tunggu server */ }
  })
  watch(terbaru, (isi) => {
    if (!isi || import.meta.server) return
    try {
      localStorage.setItem(kunci, JSON.stringify({ waktu: Date.now(), isi }))
    } catch { /* penyimpanan penuh atau diblokir */ }
  }, { immediate: true })

  return { data, status, refresh }
}
