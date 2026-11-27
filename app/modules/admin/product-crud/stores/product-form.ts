import type {
  AdminCreateProductDto,
  AdminEditProductDto,
  AdminProductFormResponse
} from '#shared/types/admin/product-crud'
import type {
  AdminRentalPointResponse
} from '#shared/types/admin/rental-point-crud'
import type { ProductSnapshotItem } from '#shared/types/admin/response/product-snapshots.response'
import type {
  AdminProductCategoryOption,
  AdminProductFormState,
  AdminProductRentalPointState,
  AdminProductSubCategoryOption
} from '../types/form'

import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'

function createEmptyState(): AdminProductFormState {
  return {
    name: '',
    SKU: '',
    InventoryNumber: '',
    categoryId: '',
    subCategoryId: '',
    descriptionHTML: '',
    deposit: 0,
    dailyPrice: 0,
    purchasePrice: 0,
    forRent: true,
    forSale: false,
    salePrice: 0,
    saleStock: 0,
    slug: '',
    rentalPoints: [],
    photos: []
  }
}

function createRentalPointState(
  response: AdminProductFormResponse
): AdminProductRentalPointState[] {
  const existingRentalPoints = new Map(
    (response.product?.rentalPoints ?? []).map(rentalPoint => [rentalPoint.rentalPointId, rentalPoint])
  )

  return response.rentalPoints.map((rentalPoint) => {
    const existingValue = existingRentalPoints.get(rentalPoint.value)

    return {
      rentalPointId: rentalPoint.value,
      rentalPointLabel: rentalPoint.label,
      rentalPointAddress: rentalPoint.address,
      lat: rentalPoint.lat,
      lng: rentalPoint.lng,
      stockQuantity: existingValue?.stockQuantity ?? 0,
      isActive: existingValue?.isActive ?? !response.product,
      saleStock: existingValue?.saleStock ?? 0,
      saleActive: existingValue?.saleActive ?? false
    }
  }).sort((left, right) => {
    return left.rentalPointAddress.localeCompare(right.rentalPointAddress, 'ru')
  })
}

function createCategoryOptions(response: AdminProductFormResponse): AdminProductCategoryOption[] {
  return response.categories.map(category => ({
    value: category.id,
    label: category.name
  }))
}

function createSubCategoryOptions(response: AdminProductFormResponse): AdminProductSubCategoryOption[] {
  return response.subCategories.map(subCategory => ({
    value: subCategory.value,
    label: subCategory.name,
    categoryId: subCategory.categoryId
  }))
}

function resolveCategoryId(
  response: AdminProductFormResponse,
  subCategoryId: string
) {
  return response.subCategories.find(subCategory => subCategory.value === subCategoryId)?.categoryId ?? ''
}

export const useAdminProductFormStore = defineStore('admin-product-form', () => {
  const state = reactive<AdminProductFormState>(createEmptyState())
  const isCreatingProduct = ref(true)
  const categories = ref<AdminProductCategoryOption[]>([])
  const subCategories = ref<AdminProductSubCategoryOption[]>([])

  const subCategoryOptions = computed(() => {
    return subCategories.value.filter(subCategory => subCategory.categoryId === state.categoryId)
  })

  function resetState() {
    isCreatingProduct.value = true
    Object.assign(state, createEmptyState())
  }

  function setCategory(categoryId: string) {
    state.categoryId = categoryId

    if (!categoryId) {
      state.subCategoryId = ''
      return
    }

    const currentSubCategory = subCategories.value.find(subCategory => subCategory.value === state.subCategoryId)

    if (!currentSubCategory || currentSubCategory.categoryId !== categoryId) {
      state.subCategoryId = ''
    }
  }

  function setSubCategory(subCategoryId: string) {
    state.subCategoryId = subCategoryId

    if (!subCategoryId) {
      return
    }

    const selectedSubCategory = subCategories.value.find(subCategory => subCategory.value === subCategoryId)

    if (selectedSubCategory) {
      state.categoryId = selectedSubCategory.categoryId
    }
  }

  function initialize(response: AdminProductFormResponse) {
    isCreatingProduct.value = !response.product
    categories.value = createCategoryOptions(response)
    subCategories.value = createSubCategoryOptions(response)

    const subCategoryId = response.product?.subCategoryId ?? ''
    const categoryId = resolveCategoryId(response, subCategoryId)

    Object.assign(state, {
      name: response.product?.name ?? '',
      SKU: response.product?.SKU ?? '',
      InventoryNumber: response.product?.InventoryNumber ?? '',
      categoryId,
      subCategoryId,
      descriptionHTML: response.product?.descriptionHTML ?? '',
      deposit: response.product?.deposit ?? 0,
      dailyPrice: response.product?.dailyPrice ?? 0,
      purchasePrice: response.product?.purchasePrice ?? 0,
      forRent: response.product?.forRent ?? true,
      forSale: response.product?.forSale ?? false,
      salePrice: response.product?.salePrice ?? 0,
      saleStock: response.product?.saleStock ?? 0,
      slug: response.product?.slug ?? '',
      rentalPoints: createRentalPointState(response),
      photos: response.product?.photos ?? []
    } satisfies AdminProductFormState)
  }

  function restoreDraft(draft: AdminProductFormState) {
    const savedPoints = new Map(draft.rentalPoints.map(point => [point.rentalPointId, point]))
    const rentalPoints = state.rentalPoints.map((point) => {
      const saved = savedPoints.get(point.rentalPointId)

      if (!saved) {
        return point
      }

      return {
        ...point,
        stockQuantity: Number(saved.stockQuantity) || 0,
        isActive: saved.isActive,
        saleStock: Number(saved.saleStock) || 0,
        saleActive: saved.saleActive
      }
    })

    Object.assign(state, {
      name: draft.name,
      SKU: draft.SKU,
      InventoryNumber: draft.InventoryNumber,
      categoryId: draft.categoryId,
      subCategoryId: draft.subCategoryId,
      descriptionHTML: draft.descriptionHTML,
      deposit: Number(draft.deposit) || 0,
      dailyPrice: Number(draft.dailyPrice) || 0,
      purchasePrice: Number(draft.purchasePrice) || 0,
      forRent: draft.forRent,
      forSale: draft.forSale,
      salePrice: Number(draft.salePrice) || 0,
      saleStock: Number(draft.saleStock) || 0,
      slug: draft.slug,
      rentalPoints,
      photos: draft.photos
    } satisfies AdminProductFormState)

    const categoryExists = categories.value.some(category => category.value === state.categoryId)

    if (!categoryExists) {
      state.categoryId = ''
      state.subCategoryId = ''
      return
    }

    const selectedSubCategory = subCategories.value.find(subCategory => subCategory.value === state.subCategoryId)

    if (!selectedSubCategory || selectedSubCategory.categoryId !== state.categoryId) {
      state.subCategoryId = ''
    }
  }

  function updateOptions(response: AdminProductFormResponse) {
    categories.value = createCategoryOptions(response)
    subCategories.value = createSubCategoryOptions(response)

    const categoryExists = categories.value.some(category => category.value === state.categoryId)

    if (!categoryExists) {
      state.categoryId = ''
      state.subCategoryId = ''
      return
    }

    const selectedSubCategory = subCategories.value.find(subCategory => subCategory.value === state.subCategoryId)

    if (!selectedSubCategory) {
      state.subCategoryId = ''
      return
    }

    if (selectedSubCategory.categoryId !== state.categoryId) {
      state.categoryId = selectedSubCategory.categoryId
    }
  }

  function applySnapshot(snapshot: ProductSnapshotItem) {
    const selectedSubCategory = subCategories.value.find(item => item.value === snapshot.subCategoryId)
    const categoryId = selectedSubCategory?.categoryId ?? ''
    const savedPoints = new Map(snapshot.availableIn.map(point => [point.rentalPointId, point]))
    const rentalPoints = state.rentalPoints.map((point) => {
      const saved = savedPoints.get(point.rentalPointId)

      if (!saved) {
        return {
          ...point,
          stockQuantity: 0,
          isActive: false,
          saleStock: 0,
          saleActive: false
        }
      }

      return {
        ...point,
        stockQuantity: saved.stockQuantity,
        isActive: saved.isActive,
        saleStock: saved.saleStock,
        saleActive: saved.saleActive
      }
    })
    const photos = snapshot.photos
      .filter(photo => photo.alive)
      .sort((left, right) => left.position - right.position)
      .map(photo => ({
        id: photo.photoId,
        urlMin: photo.urlMin,
        urlFull: photo.urlFull,
        rotation: photo.rotation,
        position: photo.position
      }))

    Object.assign(state, {
      name: snapshot.name,
      SKU: snapshot.SKU ?? '',
      InventoryNumber: snapshot.InventoryNumber ?? '',
      categoryId,
      subCategoryId: categoryId ? snapshot.subCategoryId : '',
      descriptionHTML: snapshot.descriptionHTML ?? '',
      deposit: snapshot.deposit,
      dailyPrice: snapshot.dailyPrice,
      purchasePrice: snapshot.purchasePrice,
      forRent: snapshot.forRent,
      forSale: snapshot.forSale,
      salePrice: snapshot.salePrice,
      saleStock: snapshot.saleStock,
      slug: snapshot.slug ?? '',
      rentalPoints,
      photos
    } satisfies AdminProductFormState)
  }

  function clear() {
    categories.value = []
    subCategories.value = []
    resetState()
  }

  function addRentalPoint(rentalPoint: AdminRentalPointResponse) {
    state.rentalPoints = [
      ...state.rentalPoints,
      {
        rentalPointId: rentalPoint.id,
        rentalPointLabel: rentalPoint.label,
        rentalPointAddress: rentalPoint.address,
        lat: rentalPoint.lat,
        lng: rentalPoint.lng,
        stockQuantity: 0,
        isActive: isCreatingProduct.value,
        saleStock: 0,
        saleActive: false
      }
    ].sort((left, right) => {
      return left.rentalPointAddress.localeCompare(right.rentalPointAddress, 'ru')
    })
  }

  function updateRentalPoint(rentalPoint: AdminRentalPointResponse) {
    const current = state.rentalPoints.find(item => item.rentalPointId === rentalPoint.id)

    if (!current) {
      return
    }

    current.rentalPointLabel = rentalPoint.label
    current.rentalPointAddress = rentalPoint.address
    current.lat = rentalPoint.lat
    current.lng = rentalPoint.lng
  }

  function removeRentalPoint(rentalPointId: string) {
    state.rentalPoints = state.rentalPoints.filter(rentalPoint => rentalPoint.rentalPointId !== rentalPointId)
  }

  function buildCreatePayload(): AdminCreateProductDto {
    const rentalPoints = (state.rentalPoints as AdminProductRentalPointState[]).map(
      (rentalPoint): AdminCreateProductDto['rentalPoints'][number] => ({
        rentalPointId: rentalPoint.rentalPointId,
        stockQuantity: Number(rentalPoint.stockQuantity) || 0,
        isActive: rentalPoint.isActive,
        saleStock: Number(rentalPoint.saleStock) || 0,
        saleActive: rentalPoint.saleActive
      })
    )
    const saleStock = rentalPoints.reduce((total, rentalPoint) => {
      if (!rentalPoint.saleActive) {
        return total
      }

      return total + rentalPoint.saleStock
    }, 0)

    return {
      name: state.name,
      SKU: state.SKU,
      InventoryNumber: state.InventoryNumber.trim(),
      subCategoryId: state.subCategoryId,
      descriptionHTML: state.descriptionHTML.trim() || null,
      deposit: Number(state.deposit) || 0,
      dailyPrice: Number(state.dailyPrice) || 0,
      purchasePrice: Number(state.purchasePrice) || 0,
      forRent: state.forRent,
      forSale: state.forSale,
      salePrice: Number(state.salePrice) || 0,
      saleStock,
      slug: state.slug.trim() || null,
      rentalPoints,
      photos: state.photos.map((photo, index) => ({
        id: photo.id,
        urlMin: photo.urlMin,
        urlFull: photo.urlFull,
        rotation: photo.rotation,
        position: index
      }))
    }
  }

  function buildUpdatePayload(productId: string): AdminEditProductDto {
    return {
      id: productId,
      ...buildCreatePayload()
    }
  }

  return {
    state,
    categories,
    subCategories,
    subCategoryOptions,
    setCategory,
    setSubCategory,
    initialize,
    restoreDraft,
    applySnapshot,
    updateOptions,
    clear,
    addRentalPoint,
    updateRentalPoint,
    removeRentalPoint,
    buildCreatePayload,
    buildUpdatePayload
  }
})
