import { storeToRefs } from 'pinia'
import { computed } from 'vue'

import { seedCategories } from '#shared/config/seedCategories'
import { useCatalogStore } from '../stores/catalog'
import { buildCatalogPath } from '../utils/catalog-dto'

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
  const catalogStore = useCatalogStore()
  const { categories, filters } = storeToRefs(catalogStore)

  const currentCategory = computed<CatalogSelectionCategory | null>(() => {
    const slug = filters.value.category
    if (!slug) {
      return null
    }

    const fromStore = categories.value.find(category => category.slug === slug)
    if (fromStore) {
      return {
        name: fromStore.name,
        slug: fromStore.slug,
        subCategories: fromStore.subCategories.map(subCategory => ({
          name: subCategory.name,
          slug: subCategory.slug,
          productCount: subCategory.productCount
        }))
      }
    }

    const fromSeed = seedCategories.find(category => category.slug === slug)
    if (!fromSeed) {
      return null
    }

    return {
      name: fromSeed.name,
      slug: fromSeed.slug,
      subCategories: fromSeed.subCategories.map(subCategory => ({
        name: subCategory.name,
        slug: subCategory.slug,
        productCount: 0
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
    const items: CatalogBreadcrumbItem[] = [
      {
        label: 'Главная',
        path: '/'
      },
      {
        label: 'Каталог',
        path: buildCatalogPath()
      }
    ]

    if (currentCategory.value) {
      items.push({
        label: currentCategory.value.name,
        path: buildCatalogPath(currentCategory.value.slug)
      })
    }

    if (currentSubCategory.value && currentCategory.value) {
      items.push({
        label: currentSubCategory.value.name,
        path: buildCatalogPath(currentCategory.value.slug, currentSubCategory.value.slug)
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

    return [...categoryWithCounts.subCategories].sort((left, right) => {
      if (right.productCount !== left.productCount) {
        return right.productCount - left.productCount
      }

      return left.name.localeCompare(right.name, 'ru')
    })
  })

  return {
    currentCategory,
    currentSubCategory,
    pageTitle,
    breadcrumbTrail,
    visibleSubcategories
  }
}
