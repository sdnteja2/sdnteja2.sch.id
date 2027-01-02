import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tresTemplateOptions from '@tresjs/core/template-compiler-options'
import { buatHalamanAplikasi } from './scripts/halaman-aplikasi'
import { potongHalaman } from './shared/utils/jadu'

const contentRoutes = [
  '/',
  '/data',
  '/data/sekolah',
  '/data/guru',
  '/data/siswa',
  '/kunjungan',
  '/layanan',
  '/layanan/aduan',
  '/layanan/nilai',
  '/layanan/privasi-jadu',
  '/publikasi/prestasi',
  '/publikasi/riset',
  '/spmb',
  '/spmb/daftar',
  '/media',
  '/media/buku',
  '/media/video',
  '/publikasi',
  '/publikasi/artikel',
  '/publikasi/berita',
  '/publikasi/kegiatan',
  '/publikasi/panduan',
  ...['orang-tua', 'ipas', 'kokurikuler', 'asesmen', 'menulis'].map(p => `/publikasi/panduan/${p}`)
]

const mapContentDir = (dir: string, prefix: string) => {
  const full = resolve(process.cwd(), dir)
  if (existsSync(full)) {
    readdirSync(full, { withFileTypes: true }).forEach((entry) => {
      if (entry.isDirectory()) {
        mapContentDir(`${dir}/${entry.name}`, `${prefix}/${entry.name}`)
      } else if (
        entry.isFile()
        && (entry.name.endsWith('.md') || entry.name.endsWith('.yml') || entry.name.endsWith('.yaml'))
      ) {
        const slug = entry.name.replace(/^\d+\./, '').replace(/\.(md|yml|yaml)$/, '')
        contentRoutes.push(`${prefix}/${slug}`)
      }
    })
  }
}

mapContentDir('content/artikel', '/publikasi/artikel')
mapContentDir('content/berita', '/publikasi/berita')
mapContentDir('content/kegiatan', '/publikasi/kegiatan')
mapContentDir('content/buku', '/media/buku')
mapContentDir('content/panduan', '/publikasi/panduan')

export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/image',
    '@nuxt/ui',
    '@nuxtjs/seo',
    '@nuxt/content',
    'nuxt-studio',
    '@stefanobartoletti/nuxt-social-share',
    '@nuxt/scripts',
    'nuxt-pdf-kit',
    '@tresjs/nuxt'
  ],

  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css'],

  site: {
    url: 'https://sdnteja2.sch.id',
    name: 'SDN Teja II',
    description:
      'Website resmi SD Negeri Teja II, Kecamatan Rajagaluh, Kabupaten Majalengka. Sekolah ramah anak yang menumbuhkan karakter, literasi, dan potensi siswa.',
    defaultLocale: 'id',
    indexable: true,
    trailingSlash: false
  },

  runtimeConfig: {
    // Web app Apps Script spreadsheet sekolah (SPMB dan aduan); diisi lewat secret NUXT_SPMB_URL dan NUXT_SPMB_KUNCI
    spmb: { url: '', kunci: '' },
    public: {
      appsScriptUrl: process.env.NUXT_PUBLIC_APPS_SCRIPT_URL || 'https://script.google.com/macros/s/AKfycbxPgMoh21zkt6ZUaaGpXAeZXPnKM_we4HEPPjqSPC79qq-YIUw9YREyeMcfh_aYiT0/exec'
    },
    cloudinary: {
      apiKey: '',
      apiSecret: '',
      cloudName: ''
    }
  },

  routeRules: {
    '/**': { prerender: true },
    '/verifikasi/**': { prerender: false },
    '/surat/**': { prerender: false },
    '/ppdb': { redirect: { to: '/spmb', statusCode: 301 } },
    '/api/spmb/**': { prerender: false, robots: false, headers: { 'cache-control': 'no-store' } },
    '/api/layanan/**': { prerender: false, robots: false, headers: { 'cache-control': 'no-store' } },
    '/api/nilai': { prerender: false, robots: false, headers: { 'cache-control': 'no-store' } },
    '/api/jadu': { prerender: false, robots: false, headers: { 'cache-control': 'no-store' } },
    '/api/prestasi': { prerender: false, robots: false },
    '/api/situs/**': { prerender: false, robots: false },
    '/api/sinkron': { prerender: false, robots: false, headers: { 'cache-control': 'no-store' } },
    '/aplikasi.json': { headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=3600' } },
    '/pdf-proxy/**': { prerender: false, robots: false },
    '/media/buku/**': { ogImage: false },
    '/media/video': { ogImage: false },
    '/publikasi/kegiatan/**': { ogImage: false },
    '/artikel/**': { redirect: { to: '/publikasi/artikel/**', statusCode: 301 } },
    '/berita/**': { redirect: { to: '/publikasi/berita/**', statusCode: 301 } },
    '/kegiatan/**': { redirect: { to: '/publikasi/kegiatan/**', statusCode: 301 } },
    '/buku/**': { redirect: { to: '/media/buku/**', statusCode: 301 } },
    '/_og/**': {
      headers: {
        'Cache-Control': 'public, max-age=0, s-maxage=43200, must-revalidate',
        'CDN-Cache-Control': 'max-age=43200'
      }
    }
  },

  compatibilityDate: '2026-06-30',

  nitro: {
    prerender: {
      crawlLinks: true,
      concurrency: 4,
      routes: contentRoutes,
      ignore: ['/__nuxt_content/']
    }
  },

  vite: {
    optimizeDeps: {
      include: ['slugify']
    },
    vue: {
      template: {
        compilerOptions: {
          // Tag <Tres*> dan <primitive> adalah objek three.js, bukan komponen Vue.
          // @tresjs/nuxt mengaturnya lewat vue.compilerOptions, tetapi di Nuxt 4.7 opsi itu
          // tidak sampai ke compiler template Vite, jadi dipasang langsung di sini.
          isCustomElement: tresTemplateOptions.template.compilerOptions.isCustomElement
        }
      }
    }
  },

  hooks: {
    async 'build:before'() {
      const metaPath = resolve(process.cwd(), '.nuxt/component-meta.mjs')
      try {
        if (!existsSync(metaPath)) {
          writeFileSync(metaPath, 'export default {}\n', 'utf-8')
        }
      } catch {
        // Ignore
      }

      // Generate search-index.json before build
      try {
        const { buildSearchIndex } = await import('./scripts/generate-search-index.mjs')
        const items = buildSearchIndex()
        const searchIndexPath = resolve(process.cwd(), 'public/search-index.json')
        writeFileSync(searchIndexPath, JSON.stringify(items, null, 2), 'utf-8')
      } catch (err) {
        console.warn('Failed to build search index:', err)
      }
    },
    // Pengetahuan asisten Jadu: isi halaman situs saja, tanpa halaman per buku dan per video.
    // Artikel PPDB 2025 dikecualikan karena tanggalnya sudah lewat; rujukan SPMB adalah halaman /spmb
    'nitro:init'(nitro) {
      nitro.hooks.hook('prerender:done', () => {
        const folder = nitro.options.output.publicDir
        const potongan = readdirSync(folder, { recursive: true, encoding: 'utf-8' })
          .map(f => f.replaceAll('\\', '/'))
          .filter(f => f.endsWith('.md') && !/^(sitemap|media\/(buku|video)\/|publikasi\/artikel\/penerimaan-peserta)/.test(f))
          .flatMap(f => potongHalaman(readFileSync(resolve(folder, f), 'utf-8'), f === 'index.md' ? '/' : `/${f.slice(0, -3)}`))
        if (!potongan.length) throw new Error('Pengetahuan Jadu kosong: halaman .md tidak ditemukan')
        writeFileSync(resolve(folder, 'jadu.json'), JSON.stringify(potongan), 'utf-8')
        const halaman = buatHalamanAplikasi(folder)
        writeFileSync(resolve(folder, 'aplikasi.json'), JSON.stringify(halaman), 'utf-8')
        console.info(`Pengetahuan Jadu: ${potongan.length} potongan, aplikasi: ${halaman.length} halaman`)
      })
    },
    'nitro:config'() {
      const metaPath = resolve(process.cwd(), '.nuxt/component-meta.mjs')
      try {
        if (!existsSync(metaPath)) {
          writeFileSync(metaPath, 'export default {}\n', 'utf-8')
        }
      } catch {
        // Ignore
      }
    }
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  icon: {
    serverBundle: 'local'
  },

  ogImage: {
    zeroRuntime: true,
    security: {
      renderTimeout: 60000
    }
  },

  pdfKit: {
    // Diganti proxy dengan dukungan HTTP Range di server/routes/pdf-proxy/gdrive/[file].get.ts
    gdriveProxy: false
  },

  robots: {
    groups: [
      {
        userAgent: ['*'],
        allow: ['/']
      }
    ],
    sitemap: ['https://sdnteja2.sch.id/sitemap.xml']
  },

  schemaOrg: {
    identity: {
      type: 'School',
      name: 'SD Negeri Teja II',
      url: 'https://sdnteja2.sch.id',
      logo: '/logo.png'
    }
  },

  sitemap: {
    zeroRuntime: true,
    xsl: true
  },

  socialShare: {
    baseUrl: 'https://sdnteja2.sch.id'
  },

  studio: {
    repository: {
      provider: 'github',
      owner: 'sdnteja2',
      repo: 'sdnteja2.sch.id',
      branch: 'master'
    },
    editor: {
      components: {
        exclude: ['content/prose/**', 'Prose*']
      }
    }
  }
})
