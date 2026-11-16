<script lang="ts" setup>
import {
  CONTACT_PHONE,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL
} from '#shared/config/seo'
import SalePage from '~/modules/rent-page/SalePage.vue'
import { shopFaqAnswerText, shopFaqItems } from '~/modules/rent-page/shop-faq'

const pageTitle = `Купить инструмент в Краснодаре — наличие, самовывоз и доставка | ${SITE_NAME}`
const pageDescription = 'Купить электроинструмент и оборудование в Краснодаре. Товар в наличии, самовывоз в Новотитаровской и Южном, бесплатная доставка в радиусе 5 км.'
const canonicalUrl = `${SITE_URL}/shop`
const secondPhone = '+7 (918) 999-86-72'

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
  titleTemplate: '%s',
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
        'name': 'Магазин',
        'item': canonicalUrl
      }
    ]
  }),
  {
    '@type': 'FAQPage',
    '@id': `${canonicalUrl}#faq`,
    'url': canonicalUrl,
    'mainEntity': shopFaqItems.map(item => ({
      '@type': 'Question',
      'name': item.question,
      'acceptedAnswer': {
        '@type': 'Answer',
        'text': shopFaqAnswerText(item)
      }
    }))
  },
  defineOrganization({
    '@id': `${canonicalUrl}#organization`,
    'name': SITE_NAME,
    'url': canonicalUrl,
    'telephone': CONTACT_PHONE,
    'contactPoint': [
      {
        '@type': 'ContactPoint',
        'telephone': CONTACT_PHONE,
        'contactType': 'customer service'
      },
      {
        '@type': 'ContactPoint',
        'telephone': secondPhone,
        'contactType': 'customer service'
      }
    ],
    'address': [
      {
        '@type': 'PostalAddress',
        'streetAddress': 'Широкая улица, 23/1А',
        'addressLocality': 'станица Новотитаровская',
        'addressRegion': 'Краснодарский край',
        'addressCountry': 'RU'
      },
      {
        '@type': 'PostalAddress',
        'streetAddress': 'Северная улица, 16Д',
        'addressLocality': 'посёлок Южный',
        'addressRegion': 'Краснодарский край',
        'addressCountry': 'RU'
      }
    ]
  })
])
</script>

<template>
  <SalePage />
</template>
