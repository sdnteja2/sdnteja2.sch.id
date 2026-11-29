// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt({
  // Folder berawalan titik berisi konfigurasi alat pengembang lokal, bukan kode situs
  ignores: ['.*/**']
})
