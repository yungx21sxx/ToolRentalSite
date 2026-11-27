// https://nuxt.com/docs/api/configuration/nuxt-config

const SITE_URL = 'https://duck-prokat.ru'

export default defineNuxtConfig({
  runtimeConfig: {
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
    telegramChatId: process.env.TELEGRAM_CHAT_ID,
    maxBotToken: process.env.MAX_BOT_TOKEN,
    maxChatId: process.env.MAX_CHAT_ID,
    ymapsApiKey: process.env.YMAPS_API_KEY,
    orsApiKey: process.env.ORS_API_KEY,
  },
  modules: [
    '@nuxt/ui',
    '@pinia/nuxt',
    '@pinia/colada-nuxt',
    'pinia-plugin-persistedstate/nuxt',
    '@nuxtjs/device',
    '@nuxtjs/google-fonts',
    'nuxt-charts',
    '@nuxtjs/seo',
    'vue-yandex-maps/nuxt',
  ],
  yandexMaps: {
    apikey: process.env.YMAPS_API_KEY,
  },
  site: {
    url: SITE_URL,
    name: 'Duck Прокат'
  },
  routeRules: {
    '/admin/*': {
      ssr: false
    }
  },
  seo: {
    automaticDefaults: true,
    metaDataFiles: true,
    automaticOgAndTwitterTags: true,
    canonicalLowercase: true,
    redirectToCanonicalSiteUrl: process.env.NODE_ENV === 'production',
    fallbackTitle: true,
    meta: {
      applicationName: 'DuckПрокат',
      author: 'DuckПрокат',
      ogSiteName: 'DuckПрокат',
      ogLocale: 'ru_RU',
      twitterCard: 'summary_large_image',
      themeColor: '#ffffff'
    }
  },
  schemaOrg: {
    defaults: true,
    identity: {
      '@type': 'LocalBusiness',
      'name': 'Duck Прокат',
      'description': 'Прокат и аренда строительных инструментов, садовой техники и оборудования для ремонта. Выгодные условия, отличное состояние.',
      'url': SITE_URL,
      'logo': `${SITE_URL}/og-image.webp`,
      'image': `${SITE_URL}/og-image.webp`,
      'priceRange': 'от 200₽/сутки',
      'telephone': '+7 (989) 200-51-53',
      'address': {
        '@type': 'PostalAddress',
        'addressCountry': 'Россия',
        'addressRegion': 'Краснодарский край',
        'addressLocality': 'Краснодар',
        'postalCode': '350020',
        'streetAddress': 'Краснодарский край, Динской район, станица Новотитаровская, Широкая улица, 23/1А'
      },
      'openingHoursSpecification': [
        {
          '@type': 'OpeningHoursSpecification',
          'dayOfWeek': [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday'
          ],
          'opens': '09:00',
          'closes': '18:00'
        }
      ]
    }
  },
  ogImage: {
    defaults: {
      width: 1200,
      height: 630,
      extension: 'png',
      cacheMaxAgeSeconds: 60 * 60 * 24 * 7
    }
  },
  app: {
    head: {
      titleTemplate: '%s | DuckПрокат',
      htmlAttrs: {
        lang: 'ru'
      },
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon-96x96.png', sizes: '96x96' },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'shortcut icon', href: '/favicon.ico' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' }
      ],
      meta: [
        { name: 'apple-mobile-web-app-title', content: 'DuckПрокат' },
        { name: 'theme-color', content: '#ffffff' }
      ]
    }
  },
  sitemap: {
    autoLastmod: true,
    discoverImages: true,
    credits: false,
    sortEntries: true,
    exclude: ['/admin/**'],
    sources: [
      '/api/__sitemap__/urls'
    ]
  },
  robots: {
    sitemap: ['/sitemap.xml'],
    allow: ['/'],
    disallow: ['/admin', '/admin/**'],
    blockAiBots: true,
    blockNonSeoBots: true,
    credits: false
  },
  linkChecker: {
    runOnBuild: true,
    failOnError: false,
    showLiveInspections: true,
    excludeLinks: [
      '/admin/**',
      '/api/**'
    ],
    excludePages: [
      '/admin/**'
    ],
    report: {
      html: true,
      markdown: true
    }
  },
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
  nuxtChartsLegacy: {
    global: false,
    include: ['LineChart', 'AreaChart', 'DonutChart']
  },
  vite: {
    optimizeDeps: {
      include: [
        '@nuxt/ui > prosemirror-gapcursor',
        '@nuxt/ui > prosemirror-model',
        '@nuxt/ui > prosemirror-state',
        '@nuxt/ui > prosemirror-transform',
        '@nuxt/ui > prosemirror-view',
        'nuxt-charts',
        'vue-draggable-next'
      ]
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('v-calendar') || id.includes('@popperjs/core'))
                return 'calendar'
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

  piniaPluginPersistedstate: {
    storage: 'localStorage'
  },

  compatibilityDate: '2026-06-30'
})
