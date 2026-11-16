<script lang="ts" setup>
import { DEFAULT_OG_IMAGE, SITE_URL } from '#shared/config/seo'
import AdvantagesWidget from '@/modules/main-page/AdvantagesWidget.vue'
import CategoriesWidget from '~/common/ui/CategoriesWidget.vue'
import HeroWidget from '@/modules/main-page/HeroWidget.vue'
import ContactsSection from '~/common/ui/ContactsSection.vue'
import RulesWidget from '~/modules/main-page/RulesWidget.vue'
import AddressSelect from '~/common/ui/inputs/AddressSelect.vue'

const pageTitle = 'Прокат строительного инструмента и оборудования в Краснодаре'
const pageDescription = 'Аренда строительных инструментов, садовой техники и оборудования для ремонта в Краснодаре. Выгодные цены, удобное онлайн-бронирование, быстрая выдача и доставка по краю.'
const canonicalUrl = `${SITE_URL}/`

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
        'item': canonicalUrl
      }
    ]
  })
])
</script>

<template>
  <HeroWidget />
  <CategoriesWidget />
  <AdvantagesWidget />
  <RulesWidget />
  <ContactsSection />
</template>
