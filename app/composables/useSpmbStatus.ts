/** Status formulir SPMB. Buka/tutup dihitung ulang dari tanggalnya supaya simpanan lama tidak salah. */
export const useSpmbStatus = () => {
  const { data: jadwal } = useSimpanan<StatusSpmb>('/api/spmb/status')
  return { data: computed(() => jadwal.value && { ...jadwal.value, terbuka: spmbTerbuka(jadwal.value) }) }
}
