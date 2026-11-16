import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useRoute } from '#app'

import { useSiteStore } from '~/common/stores/site'
import { useCatalogStore } from '../stores/catalog'
import { buildCatalogPath, catalogModeFromPath } from '../utils/catalog-dto'

interface CatalogSelectionSubCategory {
  name: string
  slug: string
  productCount: number
}

interface CatalogSelectionCategory {
  name: string
  slug: string
  subCategories: CatalogSelectionSubCategory[]
}

export interface CatalogBreadcrumbItem {
  label: string
  path: string
}

export function useCatalogSelection() {
  const route = useRoute()
  const catalogStore = useCatalogStore()
  const { categories, filters } = storeToRefs(catalogStore)
  const { categories: siteCategories } = storeToRefs(useSiteStore())
  const mode = computed(() => catalogModeFromPath(route.path))

  const currentCategory = computed<CatalogSelectionCategory | null>(() => {
    const slug = filters.value.category
    if (!slug) {
      return null
    }

    const fromStore = categories.value.find(category => category.slug === slug)
      ?? siteCategories.value.find(category => category.slug === slug)

    if (!fromStore) {
      return null
    }

    return {
      name: fromStore.name,
      slug: fromStore.slug,
      subCategories: fromStore.subCategories.map(subCategory => ({
        name: subCategory.name,
        slug: subCategory.slug,
        productCount: subCategory.productCount[mode.value]
      }))
    }
  })

  const currentSubCategory = computed<CatalogSelectionSubCategory | null>(() => {
    if (!currentCategory.value || !filters.value.subcategory) {
      return null
    }

    return currentCategory.value.subCategories.find(
      subCategory => subCategory.slug === filters.value.subcategory
    ) ?? null
  })

  const pageTitle = computed(() => {
    return currentSubCategory.value?.name
      ?? currentCategory.value?.name
      ?? 'Каталог'
  })

  const breadcrumbTrail = computed<CatalogBreadcrumbItem[]>(() => {
    const items: CatalogBreadcrumbItem[] = mode.value === 'sale'
      ? [
          { label: 'Главная', path: '/' },
          { label: 'Магазин', path: '/shop' },
          { label: 'Каталог', path: buildCatalogPath(null, null, 'sale') }
        ]
      : [
          { label: 'Главная', path: '/' },
          { label: 'Каталог', path: buildCatalogPath() }
        ]

    if (currentCategory.value) {
      items.push({
        label: currentCategory.value.name,
        path: buildCatalogPath(currentCategory.value.slug, null, mode.value)
      })
    }

    if (currentSubCategory.value && currentCategory.value) {
      items.push({
        label: currentSubCategory.value.name,
        path: buildCatalogPath(currentCategory.value.slug, currentSubCategory.value.slug, mode.value)
      })
    }

    return items
  })

  const visibleSubcategories = computed(() => {
    const slug = filters.value.category
    if (!slug) {
      return []
    }

    const categoryWithCounts = categories.value.find(category => category.slug === slug)
    if (!categoryWithCounts) {
      return []
    }

    const channel = mode.value

    return [...categoryWithCounts.subCategories].sort((left, right) => {
      if (right.productCount[channel] !== left.productCount[channel]) {
        return right.productCount[channel] - left.productCount[channel]
      }

      return left.name.localeCompare(right.name, 'ru')
    }).map(subCategory => ({
      name: subCategory.name,
      slug: subCategory.slug,
      productCount: subCategory.productCount[channel]
    }))
  })

  return {
    currentCategory,
    currentSubCategory,
    pageTitle,
    breadcrumbTrail,
    visibleSubcategories
  }
}
