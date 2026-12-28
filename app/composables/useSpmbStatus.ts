/** Status buka/tutup formulir; dibaca di peramban karena halamannya di-prerender. */
export const useSpmbStatus = () =>
  useFetch<StatusSpmb>('/api/spmb/status', { key: 'spmb-status', server: false, lazy: true })
