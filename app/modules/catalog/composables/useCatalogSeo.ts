import { defineBreadcrumb, defineWebPage } from '@unhead/schema-org/vue'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useRoute } from '#app'

import { useSiteStore } from '~/common/stores/site'
import { DEFAULT_OG_IMAGE, SITE_URL, withSiteUrl } from '#shared/config/seo'
import { isShopCatalogPath } from '../utils/catalog-dto'

export function useCatalogSeo() {
  const route = useRoute()
  const { categories } = storeToRefs(useSiteStore())

  const categorySlug = computed(() => {
    return typeof route.params.categorySlug === 'string' ? route.params.categorySlug : null
  })

  const subcategorySlug = computed(() => {
    return typeof route.params.subcategorySlug === 'string' ? route.params.subcategorySlug : null
  })

  const matchedCategory = computed(() => {
    if (!categorySlug.value) {
      return null
    }

    return categories.value.find(category => category.slug === categorySlug.value) ?? null
  })

  const matchedSubcategory = computed(() => {
    if (!subcategorySlug.value) {
      return null
    }

    return matchedCategory.value?.subCategories.find(
      subCategory => subCategory.slug === subcategorySlug.value
    ) ?? null
  })

  const seoTargetName = computed(() => {
    return matchedSubcategory.value?.name ?? matchedCategory.value?.name ?? 'строительный инструмент'
  })

  const isSale = computed(() => isShopCatalogPath(route.path))
  const canonicalUrl = computed(() => withSiteUrl(route.path))

  const seoTitle = computed(() => {
    if (isSale.value) {
      if (matchedSubcategory.value || matchedCategory.value) {
        return `${seoTargetName.value} купить в Краснодаре`
      }

      return 'Купить строительный инструмент в Краснодаре'
    }

    if (matchedSubcategory.value || matchedCategory.value) {
      return `${seoTargetName.value} в аренду в Краснодаре`
    }

    return 'Каталог аренды строительного инструмента в Краснодаре'
  })

  const seoDescription = computed(() => {
    if (isSale.value) {
      if (matchedSubcategory.value) {
        return `${matchedSubcategory.value.name} купить в Краснодаре. Разовая цена, наличие и удобный заказ в DuckПрокат.`
      }

      if (matchedCategory.value) {
        return `${matchedCategory.value.name} купить в Краснодаре. Выберите инструмент и оформите покупку в DuckПрокат.`
      }

      return 'Купить строительный инструмент и оборудование в Краснодаре. Каталог с разовой ценой и наличием в DuckПрокат.'
    }

    if (matchedSubcategory.value) {
      return `${matchedSubcategory.value.name} в аренду в Краснодаре на выгодных условиях. Актуальные цены, онлайн-бронирование и удобная выдача инструмента в DuckПрокат.`
    }

    if (matchedCategory.value) {
      return `${matchedCategory.value.name} в аренду в Краснодаре. Выберите подходящее оборудование, забронируйте онлайн и получите инструмент в DuckПрокат без лишних сложностей.`
    }

    return 'Прокат строительного инструмента и оборудования в Краснодаре. Удобный каталог, онлайн-бронирование и выгодные условия аренды в DuckПрокат.'
  })

  const breadcrumbItems = computed(() => {
    const catalogBase = isSale.value ? '/shop/catalog' : '/catalog'
    const items = isSale.value
      ? [
          {
            '@type': 'ListItem' as const,
            'position': 1,
            'name': 'Главная',
            'item': SITE_URL
          },
          {
            '@type': 'ListItem' as const,
            'position': 2,
            'name': 'Магазин',
            'item': withSiteUrl('/shop')
          },
          {
            '@type': 'ListItem' as const,
            'position': 3,
            'name': 'Каталог',
            'item': withSiteUrl('/shop/catalog')
          }
        ]
      : [
          {
            '@type': 'ListItem' as const,
            'position': 1,
            'name': 'Главная',
            'item': SITE_URL
          },
          {
            '@type': 'ListItem' as const,
            'position': 2,
            'name': 'Каталог',
            'item': withSiteUrl('/catalog')
          }
        ]

    if (matchedCategory.value) {
      items.push({
        '@type': 'ListItem' as const,
        'position': items.length + 1,
        'name': matchedCategory.value.name,
        'item': withSiteUrl(`${catalogBase}/${matchedCategory.value.slug}`)
      })
    }

    if (matchedSubcategory.value && matchedCategory.value) {
      items.push({
        '@type': 'ListItem' as const,
        'position': items.length + 1,
        'name': matchedSubcategory.value.name,
        'item': withSiteUrl(`${catalogBase}/${matchedCategory.value.slug}/${matchedSubcategory.value.slug}`)
      })
    }

    return items
  })

  useSeoMeta({
    title: () => seoTitle.value,
    description: () => seoDescription.value,
    ogTitle: () => seoTitle.value,
    ogDescription: () => seoDescription.value,
    ogImage: () => DEFAULT_OG_IMAGE,
    ogUrl: () => canonicalUrl.value,
    twitterTitle: () => seoTitle.value,
    twitterDescription: () => seoDescription.value,
    twitterImage: () => DEFAULT_OG_IMAGE,
    twitterCard: 'summary_large_image'
  })

  useHead({
    link: [
      {
        rel: 'canonical',
        href: () => canonicalUrl.value
      }
    ]
  })

  useSchemaOrg(computed(() => [
    defineWebPage({
      '@type': 'CollectionPage',
      '@id': `${canonicalUrl.value}#webpage`,
      'url': canonicalUrl.value,
      'name': seoTitle.value,
      'description': seoDescription.value,
      'isPartOf': {
        '@id': `${SITE_URL}#website`
      }
    }),
    defineBreadcrumb({
      '@id': `${canonicalUrl.value}#breadcrumb`,
      'itemListElement': breadcrumbItems.value
    })
  ]))
}
