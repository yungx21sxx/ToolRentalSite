// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/ui',
    '@pinia/nuxt',
    '@pinia/colada-nuxt',
    'pinia-plugin-persistedstate/nuxt',
    '@nuxtjs/device',
    '@nuxtjs/google-fonts',
    'nuxt-charts'
  ],
  ui: {
    colorMode: false
  },
  sourcemap: {
    server: process.env.NODE_ENV !== 'production',
    client: process.env.NODE_ENV !== 'production'
  },
  googleFonts: {
    families: {
      Inter: true
    }
  },
    nuxtCharts: {
    global: false,
    include: ['LineChart'],
  },
  vite: {
    optimizeDeps: {
      include: [
        '@nuxt/ui > prosemirror-state',
        '@nuxt/ui > prosemirror-transform',
        '@nuxt/ui > prosemirror-model',
        '@nuxt/ui > prosemirror-view',
        '@nuxt/ui > prosemirror-gapcursor'
      ]
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('v-calendar') || id.includes('@popperjs/core'))
                return 'calendar'
              if (id.includes('tiptap'))
                return 'tiptap'
            }
          }
        }
      }
    }
  },
  nitro: {
    minify: true,
    serveStatic: false,
    compressPublicAssets: {
      brotli: true,
      gzip: true
    },
    experimental: {
      websocket: true
    }
  },
  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css'],

  routeRules: {
    '/': { prerender: true }
  },

  piniaPluginPersistedstate: {
    storage: 'localStorage'
  },

  compatibilityDate: '2026-06-30'
})
