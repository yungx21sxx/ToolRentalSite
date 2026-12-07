import { DEFAULT_OG_IMAGE, SITE_URL, withSiteUrl } from '#shared/config/seo'
import { isShopCatalogPath } from '~/modules/catalog/utils/catalog-dto'

interface CatalogSeoCategory {
  name: string
  slug: string
  subCategories: Array<{
    name: string
    slug: string
  }>
}

export interface CatalogSeoInput {
  path: string
  categorySlug: string | null
  subcategorySlug: string | null
  categories: CatalogSeoCategory[]
}

export interface CatalogSeoBreadcrumb {
  '@type': 'ListItem'
  'position': number
  'name': string
  'item': string
}

export interface CatalogSeoContent {
  title: string
  description: string
  canonicalUrl: string
  breadcrumbItems: CatalogSeoBreadcrumb[]
  ogImage: string
}

function breadcrumb(
  position: number,
  name: string,
  item: string
): CatalogSeoBreadcrumb {
  return {
    '@type': 'ListItem',
    'position': position,
    'name': name,
    'item': item
  }
}

export function buildCatalogSeo(input: CatalogSeoInput): CatalogSeoContent {
  const category = input.categorySlug
    ? input.categories.find(item => item.slug === input.categorySlug) ?? null
    : null
  const subcategory = input.subcategorySlug
    ? category?.subCategories.find(item => item.slug === input.subcategorySlug) ?? null
    : null
  const seoTargetName = subcategory?.name ?? category?.name ?? 'строительный инструмент'
  const isSale = isShopCatalogPath(input.path)
  const hasTarget = Boolean(subcategory || category)
  const canonicalUrl = withSiteUrl(input.path)
  const catalogBase = isSale ? '/shop/catalog' : '/catalog'

  let title = 'Каталог аренды строительного инструмента в Краснодаре'
  let description = 'Прокат строительного инструмента и оборудования в Краснодаре. Удобный каталог, онлайн-бронирование и выгодные условия аренды в DuckПрокат.'

  if (isSale && hasTarget) {
    title = `${seoTargetName} купить в Краснодаре`
  } else if (isSale) {
    title = 'Купить строительный инструмент в Краснодаре'
  } else if (hasTarget) {
    title = `${seoTargetName} в аренду в Краснодаре`
  }

  if (isSale && subcategory) {
    description = `${subcategory.name} купить в Краснодаре. Разовая цена, наличие и удобный заказ в DuckПрокат.`
  } else if (isSale && category) {
    description = `${category.name} купить в Краснодаре. Выберите инструмент и оформите покупку в DuckПрокат.`
  } else if (isSale) {
    description = 'Купить строительный инструмент и оборудование в Краснодаре. Каталог с разовой ценой и наличием в DuckПрокат.'
  } else if (subcategory) {
    description = `${subcategory.name} в аренду в Краснодаре на выгодных условиях. Актуальные цены, онлайн-бронирование и удобная выдача инструмента в DuckПрокат.`
  } else if (category) {
    description = `${category.name} в аренду в Краснодаре. Выберите подходящее оборудование, забронируйте онлайн и получите инструмент в DuckПрокат без лишних сложностей.`
  }

  const breadcrumbItems = isSale
    ? [
        breadcrumb(1, 'Главная', SITE_URL),
        breadcrumb(2, 'Магазин', withSiteUrl('/shop')),
        breadcrumb(3, 'Каталог', withSiteUrl('/shop/catalog'))
      ]
    : [
        breadcrumb(1, 'Главная', SITE_URL),
        breadcrumb(2, 'Каталог', withSiteUrl('/catalog'))
      ]

  if (category) {
    breadcrumbItems.push(breadcrumb(
      breadcrumbItems.length + 1,
      category.name,
      withSiteUrl(`${catalogBase}/${category.slug}`)
    ))
  }

  if (subcategory && category) {
    breadcrumbItems.push(breadcrumb(
      breadcrumbItems.length + 1,
      subcategory.name,
      withSiteUrl(`${catalogBase}/${category.slug}/${subcategory.slug}`)
    ))
  }

  return {
    title,
    description,
    canonicalUrl,
    breadcrumbItems,
    ogImage: DEFAULT_OG_IMAGE
  }
}
