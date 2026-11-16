import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useRoute } from '#app'

import { useCatalogStore } from '../stores/catalog'
import { buildCatalogPath, buildCatalogRouteQueryFromFilters, catalogModeFromPath } from '../utils/catalog-dto'

export function useCatalogCategoryNav() {
  const route = useRoute()
  const catalogStore = useCatalogStore()
  const { categories, isCategoriesLoading, filters, rentalPointId } = storeToRefs(catalogStore)
  const mode = computed(() => catalogModeFromPath(route.path))

  const orderedCategories = computed(() => {
    const selectedSlug = filters.value.category
    if (!selectedSlug) {
      return categories.value
    }

    const selectedIndex = categories.value.findIndex(category => category.slug === selectedSlug)
    const selected = categories.value[selectedIndex]
    if (!selected || selectedIndex <= 0) {
      return categories.value
    }

    return [
      selected,
      ...categories.value.slice(0, selectedIndex),
      ...categories.value.slice(selectedIndex + 1)
    ]
  })

  function isCategoryActive(slug: string) {
    return filters.value.category === slug
  }

  function isCategoryOnlyActive(slug: string) {
    return filters.value.category === slug
      && !filters.value.subcategory
  }

  function isSubCategoryActive(categorySlug: string, subSlug: string) {
    return filters.value.category === categorySlug
      && filters.value.subcategory === subSlug
  }

  function categoryRoute(categorySlug: string) {
    return {
      path: buildCatalogPath(categorySlug, null, mode.value),
      query: buildCatalogRouteQueryFromFilters({
        ...filters.value,
        category: categorySlug,
        subcategory: null
      }, 1, rentalPointId.value, mode.value)
    }
  }

  function subcategoryRoute(categorySlug: string, subSlug: string) {
    return {
      path: buildCatalogPath(categorySlug, subSlug, mode.value),
      query: buildCatalogRouteQueryFromFilters({
        ...filters.value,
        category: categorySlug,
        subcategory: subSlug
      }, 1, rentalPointId.value, mode.value)
    }
  }

  function selectCategory(slug: string) {
    catalogStore.selectCategory(slug)
  }

  function selectSubcategory(categorySlug: string, subSlug: string) {
    catalogStore.selectSubcategory(categorySlug, subSlug)
  }

  function categoryIconSrc(slug: string) {
    return `/categories-icons/${slug}.svg`
  }

  return {
    mode,
    categories,
    isCategoriesLoading,
    filters,
    orderedCategories,
    isCategoryActive,
    isCategoryOnlyActive,
    isSubCategoryActive,
    categoryRoute,
    subcategoryRoute,
    selectCategory,
    selectSubcategory,
    categoryIconSrc
  }
}
