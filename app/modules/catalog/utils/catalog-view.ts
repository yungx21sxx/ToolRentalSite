import type { RouteLocationRaw } from 'vue-router'
import type { CatalogMode } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CatalogInitCategoryResponse } from '#shared/types/client/response/categories-init.response'
import type { CatalogFilters } from '~/modules/catalog/types/catalog-filters'

import {
  buildCatalogPath,
  buildCatalogRouteQueryFromFilters
} from '~/modules/catalog/utils/catalog-dto'

interface NamedCategory {
  name: string
  slug: string
  subCategories: Array<{
    name: string
    slug: string
  }>
}

export interface CatalogNavSubcategory {
  id: string
  name: string
  slug: string
  productCount: number
  to: RouteLocationRaw
  active: boolean
}

export interface CatalogNavCategory {
  id: string
  name: string
  slug: string
  productCount: number
  iconSrc: string
  to: RouteLocationRaw
  active: boolean
  categoryOnlyActive: boolean
  subCategories: CatalogNavSubcategory[]
}

export interface CatalogSubcategoryChip {
  name: string
  slug: string
  productCount: number
  to: RouteLocationRaw
  active: boolean
}

export interface CatalogBreadcrumbViewItem {
  label: string
  icon?: string
  to: RouteLocationRaw
}

function catalogLocation(
  categorySlug: string | null,
  subcategorySlug: string | null,
  filters: CatalogFilters,
  rentalPointId: string | null,
  mode: CatalogMode
): RouteLocationRaw {
  return {
    path: buildCatalogPath(categorySlug, subcategorySlug, mode),
    query: buildCatalogRouteQueryFromFilters({
      ...filters,
      category: categorySlug,
      subcategory: subcategorySlug
    }, 1, rentalPointId, mode)
  }
}

function findNamedCategory(categories: NamedCategory[], slug: string | null) {
  if (!slug) {
    return null
  }

  return categories.find(category => category.slug === slug) ?? null
}

export function resolveCatalogSelection(
  catalogCategories: NamedCategory[],
  siteCategories: NamedCategory[],
  filters: CatalogFilters
) {
  const category = findNamedCategory(catalogCategories, filters.category)
    ?? findNamedCategory(siteCategories, filters.category)

  if (!category || !filters.subcategory) {
    return {
      category,
      subcategory: null
    }
  }

  return {
    category,
    subcategory: category.subCategories.find(subCategory => subCategory.slug === filters.subcategory) ?? null
  }
}

export function buildCatalogPageTitle(
  catalogCategories: NamedCategory[],
  siteCategories: NamedCategory[],
  filters: CatalogFilters
) {
  const selection = resolveCatalogSelection(catalogCategories, siteCategories, filters)

  return selection.subcategory?.name
    ?? selection.category?.name
    ?? 'Каталог'
}

export function buildCatalogBreadcrumbs(
  catalogCategories: NamedCategory[],
  siteCategories: NamedCategory[],
  filters: CatalogFilters,
  rentalPointId: string | null,
  mode: CatalogMode
): CatalogBreadcrumbViewItem[] {
  const selection = resolveCatalogSelection(catalogCategories, siteCategories, filters)
  const query = buildCatalogRouteQueryFromFilters(filters, 1, rentalPointId, mode)
  const items = mode === 'sale'
    ? [
        { label: 'Главная', path: '/' },
        { label: 'Магазин', path: '/shop' },
        { label: 'Каталог', path: buildCatalogPath(null, null, 'sale') }
      ]
    : [
        { label: 'Главная', path: '/' },
        { label: 'Каталог', path: buildCatalogPath() }
      ]

  if (selection.category) {
    items.push({
      label: selection.category.name,
      path: buildCatalogPath(selection.category.slug, null, mode)
    })
  }

  if (selection.subcategory && selection.category) {
    items.push({
      label: selection.subcategory.name,
      path: buildCatalogPath(selection.category.slug, selection.subcategory.slug, mode)
    })
  }

  return items.map((item, index) => {
    if (index === 0) {
      return {
        label: item.label,
        to: item.path,
        icon: 'i-lucide-house'
      }
    }

    return {
      label: item.label,
      to: {
        path: item.path,
        query
      }
    }
  })
}

export function buildCatalogModeLink(
  nextMode: CatalogMode,
  filters: CatalogFilters,
  rentalPointId: string | null
): RouteLocationRaw {
  if (nextMode === 'sale') {
    return {
      path: buildCatalogPath(filters.category, filters.subcategory, 'sale'),
      query: {
        sortBy: filters.sortBy !== 'default' ? filters.sortBy : undefined
      }
    }
  }

  return {
    path: buildCatalogPath(filters.category, filters.subcategory, 'rent'),
    query: buildCatalogRouteQueryFromFilters(filters, 1, rentalPointId, 'rent')
  }
}

function orderCategories(categories: CatalogInitCategoryResponse[], selectedSlug: string | null) {
  if (!selectedSlug) {
    return categories
  }

  const selectedIndex = categories.findIndex(category => category.slug === selectedSlug)
  const selected = categories[selectedIndex]

  if (!selected || selectedIndex <= 0) {
    return categories
  }

  return [
    selected,
    ...categories.slice(0, selectedIndex),
    ...categories.slice(selectedIndex + 1)
  ]
}

export function buildCatalogCategoryNav(
  categories: CatalogInitCategoryResponse[],
  filters: CatalogFilters,
  rentalPointId: string | null,
  mode: CatalogMode
): CatalogNavCategory[] {
  return orderCategories(categories, filters.category).map((category) => {
    const active = filters.category === category.slug

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      productCount: category.productCount[mode],
      iconSrc: `/categories-icons/${category.slug}.svg`,
      to: catalogLocation(category.slug, null, filters, rentalPointId, mode),
      active,
      categoryOnlyActive: active && !filters.subcategory,
      subCategories: category.subCategories.map(subCategory => ({
        id: subCategory.id,
        name: subCategory.name,
        slug: subCategory.slug,
        productCount: subCategory.productCount[mode],
        to: catalogLocation(category.slug, subCategory.slug, filters, rentalPointId, mode),
        active: active && filters.subcategory === subCategory.slug
      }))
    }
  })
}

export function buildCatalogSubcategoryChips(
  categories: CatalogInitCategoryResponse[],
  filters: CatalogFilters,
  rentalPointId: string | null,
  mode: CatalogMode
): CatalogSubcategoryChip[] {
  if (!filters.category) {
    return []
  }

  const category = categories.find(item => item.slug === filters.category)

  if (!category) {
    return []
  }

  return [...category.subCategories].sort((left, right) => {
    if (right.productCount[mode] !== left.productCount[mode]) {
      return right.productCount[mode] - left.productCount[mode]
    }

    return left.name.localeCompare(right.name, 'ru')
  }).map(subCategory => ({
    name: subCategory.name,
    slug: subCategory.slug,
    productCount: subCategory.productCount[mode],
    to: catalogLocation(category.slug, subCategory.slug, filters, rentalPointId, mode),
    active: filters.subcategory === subCategory.slug
  }))
}
