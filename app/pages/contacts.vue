<script setup lang="ts">
import {
  BUSINESS_HOURS,
  CONTACT_ADDRESS,
  CONTACT_PHONE,
  DEFAULT_OG_IMAGE,
  SITE_URL
} from '#shared/config/seo'
import ContactsSection from '~/common/ui/ContactsSection.vue'

const pageTitle = 'Контакты проката инструментов в Краснодаре'
const pageDescription = `Свяжитесь с DuckПрокат: ${CONTACT_PHONE}. Адрес пункта проката: ${CONTACT_ADDRESS}. Режим работы: ${BUSINESS_HOURS}.`
const canonicalUrl = `${SITE_URL}/contacts`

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
    '@type': 'ContactPage',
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
        'item': SITE_URL
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': 'Контакты',
        'item': canonicalUrl
      }
    ]
  })
])
</script>

<template>
  <ContactsSection />
</template>
