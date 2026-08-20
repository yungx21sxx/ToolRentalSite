import type { ComputedRef, Ref } from 'vue'
import type { ProductResponse } from '#shared/types/client/response/product.response'

import { computed } from 'vue'

import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, withSiteUrl } from '#shared/config/seo'

interface UseProductSeoParams {
  product: Ref<ProductResponse | null>
  routePath: ComputedRef<string>
}

export function useProductSeo({ product, routePath }: UseProductSeoParams) {
  const breadcrumbItems = computed(() => {
    if (!product.value) {
      return [
        {
          label: 'Главная',
          to: '/',
          icon: 'i-lucide-house'
        },
        {
          label: 'Каталог',
          to: '/catalog'
        }
      ]
    }

    return [
      {
        label: 'Главная',
        to: '/',
        icon: 'i-lucide-house'
      },
      {
        label: 'Каталог',
        to: '/catalog'
      },
      {
        label: product.value.subCategory.category.name,
        to: `/catalog/${product.value.subCategory.category.slug}`
      },
      {
        label: product.value.subCategory.name,
        to: `/catalog/${product.value.subCategory.category.slug}/${product.value.subCategory.slug}`
      },
      {
        label: product.value.name
      }
    ]
  })

  const productCategorySlug = computed(() => {
    return product.value?.subCategory.category.slug ?? ''
  })

  const productSubCategorySlug = computed(() => {
    return product.value?.subCategory.slug ?? ''
  })

  const canonicalUrl = computed(() => withSiteUrl(routePath.value))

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
      return 'Карточка товара проката строительного инструмента в DuckПрокат.'
    }

    return `${product.value.name} в аренду в Краснодаре. Категория: ${product.value.subCategory.category.name}, подкатегория: ${product.value.subCategory.name}.`
  })

  const productSeoTitle = computed(() => {
    if (!product.value) {
      return 'Карточка товара'
    }

    return `${product.value.name} напрокат в Краснодаре`
  })

  const productSeoDescription = computed(() => {
    if (!product.value) {
      return 'Прокат строительного инструмента и оборудования в Краснодаре с удобным онлайн-бронированием.'
    }

    const priceLabel = new Intl.NumberFormat('ru-RU').format(product.value.dailyPrice)

    return `${product.value.name} в аренду в Краснодаре от ${priceLabel} ₽ в сутки. ${productPlainDescription.value}`
  })

  const productSchemaBreadcrumbItems = computed(() => {
    if (!product.value) {
      return [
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
    }

    return [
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
      },
      {
        '@type': 'ListItem' as const,
        'position': 3,
        'name': product.value.subCategory.category.name,
        'item': withSiteUrl(`/catalog/${product.value.subCategory.category.slug}`)
      },
      {
        '@type': 'ListItem' as const,
        'position': 4,
        'name': product.value.subCategory.name,
        'item': withSiteUrl(`/catalog/${product.value.subCategory.category.slug}/${product.value.subCategory.slug}`)
      },
      {
        '@type': 'ListItem' as const,
        'position': 5,
        'name': product.value.name,
        'item': canonicalUrl.value
      }
    ]
  })

  function applySeo() {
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

    useSchemaOrg(() => {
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
            price: product.value.dailyPrice,
            priceCurrency: 'RUB',
            availability: product.value.isAvailable
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock'
          })
        })
      ]
    })
  }

  return {
    breadcrumbItems,
    productCategorySlug,
    productSubCategorySlug,
    applySeo
  }
}
