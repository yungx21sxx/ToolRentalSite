<script lang="ts" setup>
import { DEFAULT_OG_IMAGE, SITE_URL } from '#shared/config/seo'

import CategoriesCatalog from '~/common/ui/CategoriesCatalog.vue'

const pageTitle = 'Каталог категорий магазина'
const pageDescription = 'Все категории и подкатегории инструмента на продажу: строительная техника, электроинструменты, садовое оборудование, компрессоры, лестницы и многое другое.'
const canonicalUrl = `${SITE_URL}/shop/categories`

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogImage: DEFAULT_OG_IMAGE,
  ogUrl: canonicalUrl,
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
  twitterImage: DEFAULT_OG_IMAGE,
  twitterCard: 'summary_large_image'
})

useHead({
  link: [
    {
      rel: 'canonical',
      href: canonicalUrl
    }
  ]
})

useSchemaOrg([
  defineWebPage({
    '@type': 'CollectionPage',
    '@id': `${canonicalUrl}#webpage`,
    'url': canonicalUrl,
    'name': pageTitle,
    'description': pageDescription,
    'isPartOf': {
      '@id': `${SITE_URL}#website`
    }
  }),
  defineBreadcrumb({
    '@id': `${canonicalUrl}#breadcrumb`,
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Главная',
        'item': `${SITE_URL}/shop`
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': 'Категории',
        'item': canonicalUrl
      }
    ]
  })
])
</script>

<template>
  <CategoriesCatalog />
</template>
