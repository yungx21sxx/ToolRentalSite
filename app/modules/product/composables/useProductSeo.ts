import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useRoute } from '#app'

import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, withSiteUrl } from '#shared/config/seo'
import { useSiteStore } from '~/common/stores/site'
import { useProductStore } from '../stores/product'

export function useProductSeo() {
  const route = useRoute()
  const productStore = useProductStore()
  const { mode } = storeToRefs(useSiteStore())
  const { item: product } = storeToRefs(productStore)
  const isSale = computed(() => mode.value === 'sale')

  const channelCrumb = computed(() => {
    if (isSale.value) {
      return {
        label: 'Магазин',
        to: '/shop',
        item: withSiteUrl('/shop')
      }
    }

    return {
      label: 'Каталог',
      to: '/catalog',
      item: withSiteUrl('/catalog')
    }
  })

  const catalogPrefix = computed(() => isSale.value ? '/shop/catalog' : '/catalog')

  const breadcrumbItems = computed(() => {
    const head = [
      {
        label: 'Главная',
        to: '/',
        icon: 'i-lucide-house'
      },
      {
        label: channelCrumb.value.label,
        to: channelCrumb.value.to
      }
    ]

    if (!product.value) {
      return head
    }

    const categorySlug = product.value.subCategory.category.slug
    const subcategorySlug = product.value.subCategory.slug

    return [
      ...head,
      {
        label: product.value.subCategory.category.name,
        to: `${catalogPrefix.value}/${categorySlug}`
      },
      {
        label: product.value.subCategory.name,
        to: `${catalogPrefix.value}/${categorySlug}/${subcategorySlug}`
      },
      {
        label: product.value.name
      }
    ]
  })

  const canonicalUrl = computed(() => withSiteUrl(route.path))

  const productImages = computed(() => {
    if (!product.value) {
      return [DEFAULT_OG_IMAGE]
    }

    const photoUrls = product.value.photos.map(photo => withSiteUrl(photo.urlFull))

    if (photoUrls.length > 0) {
      return photoUrls
    }

    return [withSiteUrl(product.value.photo || '/product-mock.png')]
  })

  const productPlainDescription = computed(() => {
    const rawDescription = product.value?.descriptionHTML
      ?.replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    if (rawDescription) {
      return rawDescription.slice(0, 220)
    }

    if (!product.value) {
      return isSale.value
        ? 'Карточка товара для покупки строительного инструмента в DuckПрокат.'
        : 'Карточка товара проката строительного инструмента в DuckПрокат.'
    }

    const action = isSale.value ? 'купить' : 'в аренду'

    return `${product.value.name} ${action} в Краснодаре. Категория: ${product.value.subCategory.category.name}, подкатегория: ${product.value.subCategory.name}.`
  })

  const productSeoTitle = computed(() => {
    if (!product.value) {
      return isSale.value ? 'Купить инструмент' : 'Карточка товара'
    }

    return isSale.value
      ? `${product.value.name} купить в Краснодаре`
      : `${product.value.name} напрокат в Краснодаре`
  })

  const offerPrice = computed(() => {
    if (!product.value) {
      return 0
    }

    return isSale.value ? product.value.salePrice : product.value.dailyPrice
  })

  const productSeoDescription = computed(() => {
    if (!product.value) {
      return isSale.value
        ? 'Купить строительный инструмент и оборудование в Краснодаре. Разовая цена и наличие в DuckПрокат.'
        : 'Прокат строительного инструмента и оборудования в Краснодаре с удобным онлайн-бронированием.'
    }

    const priceLabel = new Intl.NumberFormat('ru-RU').format(offerPrice.value)

    return isSale.value
      ? `${product.value.name} купить в Краснодаре за ${priceLabel} ₽. ${productPlainDescription.value}`
      : `${product.value.name} в аренду в Краснодаре от ${priceLabel} ₽ в сутки. ${productPlainDescription.value}`
  })

  const productSchemaBreadcrumbItems = computed(() => {
    const head = [
      {
        '@type': 'ListItem' as const,
        'position': 1,
        'name': 'Главная',
        'item': SITE_URL
      },
      {
        '@type': 'ListItem' as const,
        'position': 2,
        'name': channelCrumb.value.label,
        'item': channelCrumb.value.item
      }
    ]

    if (!product.value) {
      return head
    }

    const categorySlug = product.value.subCategory.category.slug
    const subcategorySlug = product.value.subCategory.slug

    return [
      ...head,
      {
        '@type': 'ListItem' as const,
        'position': 3,
        'name': product.value.subCategory.category.name,
        'item': withSiteUrl(`${catalogPrefix.value}/${categorySlug}`)
      },
      {
        '@type': 'ListItem' as const,
        'position': 4,
        'name': product.value.subCategory.name,
        'item': withSiteUrl(`${catalogPrefix.value}/${categorySlug}/${subcategorySlug}`)
      },
      {
        '@type': 'ListItem' as const,
        'position': 5,
        'name': product.value.name,
        'item': canonicalUrl.value
      }
    ]
  })

  useSeoMeta({
    title: () => productSeoTitle.value,
    description: () => productSeoDescription.value,
    ogTitle: () => productSeoTitle.value,
    ogDescription: () => productSeoDescription.value,
    ogImage: () => productImages.value[0] || DEFAULT_OG_IMAGE,
    ogUrl: () => canonicalUrl.value,
    twitterTitle: () => productSeoTitle.value,
    twitterDescription: () => productSeoDescription.value,
    twitterImage: () => productImages.value[0] || DEFAULT_OG_IMAGE,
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

  useSchemaOrg(computed(() => {
    const pageNode = defineWebPage({
      '@id': `${canonicalUrl.value}#webpage`,
      'url': canonicalUrl.value,
      'name': productSeoTitle.value,
      'description': productSeoDescription.value,
      'isPartOf': {
        '@id': `${SITE_URL}#website`
      }
    })

    const breadcrumbNode = defineBreadcrumb({
      '@id': `${canonicalUrl.value}#breadcrumb`,
      'itemListElement': productSchemaBreadcrumbItems.value
    })

    if (!product.value) {
      return [pageNode, breadcrumbNode]
    }

    return [
      pageNode,
      breadcrumbNode,
      defineProduct({
        '@id': `${canonicalUrl.value}#product`,
        'name': product.value.name,
        'sku': product.value.SKU,
        'description': productSeoDescription.value,
        'image': productImages.value,
        'category': `${product.value.subCategory.category.name} / ${product.value.subCategory.name}`,
        'brand': defineOrganization({
          name: SITE_NAME
        }),
        'offers': defineOffer({
          url: canonicalUrl.value,
          price: offerPrice.value,
          priceCurrency: 'RUB',
          availability: product.value.isAvailable
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock'
        })
      })
    ]
  }))

  return {
    breadcrumbItems
  }
}
