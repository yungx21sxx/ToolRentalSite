<script lang="ts" setup>
import type { AdminProductCategoryItem } from '#shared/types/admin/product-crud'
import type { AdminRentalPointResponse } from '#shared/types/admin/rental-point-crud'
import type { AdminProductFormState, AdminProductFormSubmitEvent } from '../types/form'

import { createError, navigateTo } from '#app'
import { storeToRefs } from 'pinia'
import { computed, defineAsyncComponent, onBeforeUnmount, ref, watch } from 'vue'

import { ApiError } from '~/common/api/client'
import { useRentalPointStore } from '~/common/stores/rental-point'
import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import {
  createAdminCategoryRequest,
  createAdminSubCategoryRequest,
  deleteAdminCategoryRequest,
  deleteAdminProductRequest,
  deleteAdminSubCategoryRequest,
  fetchAdminProductForm,
  updateAdminSubCategoryRequest
} from '../api/product-crud.api'
import { deleteAdminRentalPointRequest } from '../api/rental-points.api'
import AdminRentalPointCreateForm from '../components/AdminRentalPointCreateForm.vue'
import FileUploader from '../components/FileUploader.vue'
import { useCreateProduct } from '../composables/useCreateProduct'
import { useUpdateProduct } from '../composables/useUpdateProduct'
import { useAdminProductFormStore } from '../stores/product-form'
import { validateAdminProductForm } from '../validation/product-form'

const props = defineProps<{
  mode: 'create' | 'edit'
  productId?: string
}>()

if (props.mode === 'edit' && !props.productId) {
  throw createError({
    statusCode: 400,
    statusMessage: 'Не указан идентификатор товара для редактирования.'
  })
}

const productFormStore = useAdminProductFormStore()
const rentalPointStore = useRentalPointStore()
const createProduct = useCreateProduct()
const updateProduct = useUpdateProduct()

const isLoading = ref(false)
const isInitialized = ref(false)
const deletingRentalPointIds = ref<string[]>([])
const deletingCategoryIds = ref<string[]>([])
const deletingSubCategoryIds = ref<string[]>([])
const submitError = ref('')
const isDeleteModalOpen = ref(false)
const isCategoryModalOpen = ref(false)
const isCreatingCategory = ref(false)
const isCreatingSubCategory = ref(false)
const newCategoryName = ref('')
const newSubCategoryName = ref('')
const newSubCategoryCategoryId = ref<string | undefined>(undefined)
const availableCategories = ref<AdminProductCategoryItem[]>([])
const openedCategoryValues = ref<string[]>([])
const editingSubCategoryId = ref<string | null>(null)
const editingSubCategoryName = ref('')
const editingSubCategoryCategoryId = ref<string | undefined>(undefined)
const savingSubCategoryId = ref<string | null>(null)
const AdminProductDescriptionEditor = defineAsyncComponent(() => import('../components/AdminProductDescriptionEditor.vue'))

const {
  categories,
  state,
  subCategoryOptions
} = storeToRefs(productFormStore)

const isEditMode = computed(() => props.mode === 'edit')
const isSubmitting = computed(() => createProduct.isLoading.value || updateProduct.isLoading.value)
const pageTitle = computed(() => {
  return isEditMode.value ? 'Редактирование товара' : 'Создание товара'
})
const pageDescription = computed(() => {
  return isEditMode.value
    ? 'Обновите карточку товара, остатки по пунктам проката и базовые коммерческие параметры.'
    : 'Заполните основные данные товара и сразу задайте наличие по каждому пункту проката.'
})
const uploaderDisabled = computed(() => {
  return isSubmitting.value
})
const uploaderDisabledReason = computed(() => {
  if (isSubmitting.value) {
    return 'Дождитесь завершения сохранения товара.'
  }

  return 'Загрузка фотографий временно недоступна.'
})
const submitLabel = computed(() => {
  return isEditMode.value ? 'Сохранить изменения' : 'Создать товар'
})
const deleteOperation = computed(() => ({
  title: 'Удалить товар?',
  subtitle: 'Товар будет удален без возможности восстановления. Если он уже участвует в бронированиях, операция будет отклонена.',
  confirmText: 'Удалить товар',
  cancelText: 'Отмена',
  async onConfirm() {
    if (!props.productId) {
      return
    }

    await deleteAdminProductRequest(props.productId)
    await navigateTo('/admin')
  }
}))
const categoryModel = computed({
  get: () => state.value.categoryId || undefined,
  set: (value: string | number | null) => {
    productFormStore.setCategory(typeof value === 'string' ? value : '')
  }
})
const subCategoryModel = computed({
  get: () => state.value.subCategoryId || undefined,
  set: (value: string | number | null) => {
    productFormStore.setSubCategory(typeof value === 'string' ? value : '')
  }
})
const categoryAccordionItems = computed(() => {
  return availableCategories.value.map(category => ({
    label: category.name,
    value: category.id,
    category
  }))
})

function isDeletingRentalPoint(rentalPointId: string) {
  return deletingRentalPointIds.value.includes(rentalPointId)
}

function isDeletingCategory(categoryId: string) {
  return deletingCategoryIds.value.includes(categoryId)
}

function isDeletingSubCategory(subCategoryId: string) {
  return deletingSubCategoryIds.value.includes(subCategoryId)
}

async function handleRentalPointCreated(rentalPoint: AdminRentalPointResponse) {
  productFormStore.addRentalPoint(rentalPoint)
  await rentalPointStore.loadRentalPoints()
}

async function deleteRentalPoint(rentalPointId: string) {
  if (isDeletingRentalPoint(rentalPointId)) {
    return
  }

  deletingRentalPointIds.value = [...deletingRentalPointIds.value, rentalPointId]

  try {
    await deleteAdminRentalPointRequest(rentalPointId)
    productFormStore.removeRentalPoint(rentalPointId)
    await rentalPointStore.loadRentalPoints()
  } finally {
    deletingRentalPointIds.value = deletingRentalPointIds.value.filter(id => id !== rentalPointId)
  }
}

async function initializeForm() {
  isLoading.value = true
  isInitialized.value = false
  submitError.value = ''

  try {
    productFormStore.clear()

    const response = await fetchAdminProductForm(
      isEditMode.value ? props.productId : undefined
    )

    availableCategories.value = response.categories
    openedCategoryValues.value = response.categories.map(category => category.id)
    productFormStore.initialize(response)
    isInitialized.value = true
  } catch (error) {
    if (error instanceof ApiError) {
      throw createError({
        statusCode: error.statusCode,
        statusMessage: error.statusMessage
      })
    }

    throw error
  } finally {
    isLoading.value = false
  }
}

async function refreshFormOptions() {
  const response = await fetchAdminProductForm(
    isEditMode.value ? props.productId : undefined
  )

  availableCategories.value = response.categories
  productFormStore.updateOptions(response)
  openedCategoryValues.value = response.categories.map(category => category.id)
}

async function createCategory() {
  const name = newCategoryName.value.trim()

  if (!name || isCreatingCategory.value) {
    return
  }

  isCreatingCategory.value = true

  try {
    await createAdminCategoryRequest({ name })
    newCategoryName.value = ''
    await refreshFormOptions()
  } finally {
    isCreatingCategory.value = false
  }
}

async function createSubCategory() {
  const name = newSubCategoryName.value.trim()
  const categoryId = newSubCategoryCategoryId.value

  if (!name || !categoryId || isCreatingSubCategory.value) {
    return
  }

  isCreatingSubCategory.value = true

  try {
    await createAdminSubCategoryRequest({
      name,
      categoryId
    })
    newSubCategoryName.value = ''
    newSubCategoryCategoryId.value = categoryId
    await refreshFormOptions()
  } finally {
    isCreatingSubCategory.value = false
  }
}

async function deleteCategory(categoryId: string) {
  if (isDeletingCategory(categoryId)) {
    return
  }

  deletingCategoryIds.value = [...deletingCategoryIds.value, categoryId]

  try {
    await deleteAdminCategoryRequest(categoryId)
    await refreshFormOptions()
  } finally {
    deletingCategoryIds.value = deletingCategoryIds.value.filter(id => id !== categoryId)
  }
}

function startSubCategoryEdit(categoryId: string, subCategoryId: string, subCategoryName: string) {
  editingSubCategoryId.value = subCategoryId
  editingSubCategoryName.value = subCategoryName
  editingSubCategoryCategoryId.value = categoryId
}

function cancelSubCategoryEdit() {
  editingSubCategoryId.value = null
  editingSubCategoryName.value = ''
  editingSubCategoryCategoryId.value = undefined
  savingSubCategoryId.value = null
}

async function saveSubCategoryEdit() {
  if (
    !editingSubCategoryId.value
    || !editingSubCategoryCategoryId.value
    || !editingSubCategoryName.value.trim()
    || savingSubCategoryId.value
  ) {
    return
  }

  savingSubCategoryId.value = editingSubCategoryId.value

  try {
    await updateAdminSubCategoryRequest({
      id: editingSubCategoryId.value,
      name: editingSubCategoryName.value.trim(),
      categoryId: editingSubCategoryCategoryId.value
    })
    await refreshFormOptions()
    cancelSubCategoryEdit()
  } finally {
    savingSubCategoryId.value = null
  }
}

async function deleteSubCategory(subCategoryId: string) {
  if (isDeletingSubCategory(subCategoryId)) {
    return
  }

  deletingSubCategoryIds.value = [...deletingSubCategoryIds.value, subCategoryId]

  try {
    await deleteAdminSubCategoryRequest(subCategoryId)
    await refreshFormOptions()

    if (editingSubCategoryId.value === subCategoryId) {
      cancelSubCategoryEdit()
    }
  } finally {
    deletingSubCategoryIds.value = deletingSubCategoryIds.value.filter(id => id !== subCategoryId)
  }
}

async function submit(event: AdminProductFormSubmitEvent<AdminProductFormState>) {
  submitError.value = ''

  try {
    if (isEditMode.value && props.productId) {
      const payload = productFormStore.buildUpdatePayload(props.productId)

      const response = await updateProduct.execute(payload)

      if (response?.id) {
        await navigateTo(`/product/${response.id}`)
      }

      return
    }

    const payload = productFormStore.buildCreatePayload()
    const response = await createProduct.execute(payload)

    if (response?.id) {
      await navigateTo(`/product/${response.id}`)
    }
  } catch (error) {
    submitError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось сохранить товар'
  } finally {
    event.preventDefault()
  }
}

watch(
  () => [props.mode, props.productId] as const,
  async ([nextMode, nextProductId], [prevMode, prevProductId]) => {
    if (nextMode === prevMode && nextProductId === prevProductId) {
      return
    }

    await initializeForm()
  }
)

onBeforeUnmount(() => {
  productFormStore.clear()
})

await initializeForm()
</script>

<template>
  <UForm
    :state="state"
    :validate="validateAdminProductForm"
    class="space-y-6"
    @submit="submit"
  >
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-2">
        <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          {{ pageTitle }}
        </h2>
        <p class="text-sm text-muted">
          {{ pageDescription }}
        </p>
      </div>

      <UButton
        v-if="isEditMode"
        type="button"
        color="error"
        variant="soft"
        icon="i-lucide-trash-2"
        class="justify-center rounded-2xl"
        :disabled="isSubmitting"
        @click="isDeleteModalOpen = true"
      >
        Удалить товар
      </UButton>
    </div>

    <div
      v-if="isLoading && !isInitialized"
      class="space-y-4"
    >
      <div class="h-32 animate-pulse rounded-3xl border border-default bg-elevated/40" />
      <div class="h-80 animate-pulse rounded-3xl border border-default bg-elevated/40" />
      <div class="h-72 animate-pulse rounded-3xl border border-default bg-elevated/40" />
    </div>

    <template v-else-if="isInitialized">
      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="grid gap-4 lg:grid-cols-2">
          <UFormField
            label="Название"
            name="name"
          >
            <UInput
              v-model="state.name"
              placeholder="Например, Перфоратор Makita HR2470"
              size="xl"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Артикул"
            name="SKU"
          >
            <UInput
              v-model="state.SKU"
              placeholder="MAKITA-HR2470"
              size="xl"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Инвентарный номер"
            name="InventoryNumber"
          >
            <UInputNumber
              v-model="state.InventoryNumber"
              :min="0"
              :step="1"
              size="lg"
              class="w-full"
              orientation="vertical"
            />
          </UFormField>

          <UFormField
            label="Подкатегория"
            description="Сначала выберите категорию, затем конкретную подкатегорию."
            class="lg:col-span-2"
          >
            <div class="space-y-4">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div class="space-y-1">
                  <p class="text-sm font-medium text-highlighted">
                    Категория и подкатегория
                  </p>
                  <p class="text-xs text-muted">
                    Категории можно создавать и удалять в модалке. Подкатегория по-прежнему выбирается в форме товара.
                  </p>
                </div>

                <UButton
                  type="button"
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-folder-cog"
                  class="justify-center rounded-2xl"
                  :disabled="isSubmitting"
                  @click="isCategoryModalOpen = true"
                >
                  Управление категориями
                </UButton>
              </div>

              <div class="grid gap-4 lg:grid-cols-2">
                <UFormField
                  label="Категория"
                  name="categoryId"
                >
                  <USelect
                    v-model="categoryModel"
                    :items="categories"
                    value-key="value"
                    label-key="label"
                    placeholder="Выберите категорию"
                    size="lg"
                    class="w-full"
                  />
                </UFormField>

                <UFormField
                  label="Подкатегория"
                  name="subCategoryId"
                >
                  <USelect
                    v-model="subCategoryModel"
                    :items="subCategoryOptions"
                    value-key="value"
                    label-key="label"
                    :disabled="!state.categoryId"
                    placeholder="Выберите подкатегорию"
                    size="lg"
                    class="w-full"
                  />
                </UFormField>
              </div>
            </div>
          </UFormField>

          <UFormField
            label="Цена за сутки"
            name="dailyPrice"
          >
            <UInputNumber
              v-model="state.dailyPrice"
              orientation="vertical"
              :min="0"
              size="lg"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Закупочная цена"
            name="purchasePrice"
            description="Необязательно. Если не указывать, останется 0."
          >
            <UInputNumber
              v-model="state.purchasePrice"
              orientation="vertical"
              :min="0"
              size="lg"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Залог"
            name="deposit"
          >
            <UInputNumber
              v-model="state.deposit"
              orientation="vertical"
              :min="0"
              size="lg"
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="space-y-2">
          <h3 class="text-lg font-semibold text-highlighted">
            Описание
          </h3>
        </div>

        <UFormField
          name="descriptionHTML"
          class="mt-4"
        >
          <ClientOnly>
            <AdminProductDescriptionEditor
              v-model="state.descriptionHTML"
            />

            <template #fallback>
              <UTextarea
                :model-value="state.descriptionHTML"
                autoresize
                :rows="8"
                class="w-full"
                placeholder="Загрузка редактора..."
                disabled
              />
            </template>
          </ClientOnly>
        </UFormField>
      </div>

      <FileUploader
        v-model="state.photos"
        :product-id="props.productId"
        :disabled="uploaderDisabled"
        :disabled-reason="uploaderDisabledReason"
      />

      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="space-y-2">
          <h3 class="text-lg font-semibold text-highlighted">
            Наличие по пунктам проката
          </h3>
          <p class="text-sm text-muted">
            Для каждой точки отдельно управляем активностью карточки и остатками.
          </p>
        </div>

        <AdminRentalPointCreateForm
          class="mt-5"
          @created="handleRentalPointCreated"
        />

        <UFormField
          name="rentalPoints"
          class="mt-5"
        >
          <div class="grid gap-4 xl:grid-cols-2">
            <div
              v-for="rentalPoint in state.rentalPoints"
              :key="rentalPoint.rentalPointId"
              class="rounded-2xl border border-default bg-neutral-50 p-4 transition"
            >
              <div class="flex items-start justify-between gap-4">
                <div class="space-y-1">
                  <p class="font-medium text-highlighted">
                    {{ rentalPoint.rentalPointLabel }}
                  </p>
                  <p class="text-sm text-muted">
                    {{ rentalPoint.rentalPointAddress }}
                  </p>
                  <p class="text-xs text-muted">
                    ID: {{ rentalPoint.rentalPointId }}
                  </p>
                </div>

                <div class="flex flex-col items-end gap-3">
                  <UButton
                    type="button"
                    color="error"
                    variant="soft"
                    icon="i-lucide-trash-2"
                    class="rounded-2xl"
                    :loading="isDeletingRentalPoint(rentalPoint.rentalPointId)"
                    :disabled="isSubmitting"
                    @click="deleteRentalPoint(rentalPoint.rentalPointId)"
                  >
                    Удалить точку
                  </UButton>

                  <div class="flex items-center gap-2">
                    <span class="text-sm text-muted">
                      Активен
                    </span>
                    <USwitch v-model="rentalPoint.isActive" />
                  </div>
                </div>
              </div>

              <UFormField
                label="Остаток"
                :name="`rentalPoints.${rentalPoint.rentalPointId}.stockQuantity`"
                class="mt-4"
              >
                <UInputNumber
                  v-model="rentalPoint.stockQuantity"
                  :min="0"
                  :step="1"
                  size="lg"
                  class="w-full"
                />
              </UFormField>
            </div>
          </div>
        </UFormField>
      </div>

      <UAlert
        v-if="submitError"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :description="submitError"
      />

      <div class="flex flex-wrap gap-3">
        <UButton
          type="submit"
          color="primary"
          size="lg"
          class="rounded-2xl"
          :loading="isSubmitting"
        >
          {{ submitLabel }}
        </UButton>

        <UButton
          to="/admin"
          color="neutral"
          variant="outline"
          size="lg"
          class="rounded-2xl"
        >
          Вернуться в админку
        </UButton>
      </div>
    </template>

    <ConfirmOperationModal
      v-model:open="isDeleteModalOpen"
      :operation="deleteOperation"
    />

    <UModal
      v-model:open="isCategoryModalOpen"
      title="Управление категориями"
      description="Создавайте категории, добавляйте подкатегории в нужную категорию и редактируйте именно подкатегории."
      :ui="{
        content: 'sm:max-w-3xl',
        body: 'p-5 sm:p-6'
      }"
    >
      <template #body>
        <div class="space-y-5">
          <UAlert
            color="neutral"
            variant="outline"
            icon="i-lucide-info"
            title="Важно"
            description="После любого действия форма обновит доступные опции автоматически. Категории здесь не редактируются, редактирование доступно только для подкатегорий."
          />

          <div class="grid gap-4 xl:grid-cols-2">
            <div class="rounded-2xl border border-default bg-neutral-50 p-4">
              <div class="space-y-2">
                <p class="text-sm font-medium text-highlighted">
                  Новая категория
                </p>
                <p class="text-xs text-muted">
                  Категория появится в списке сразу после сохранения.
                </p>
              </div>

              <div class="mt-4 flex flex-col gap-3 sm:flex-row">
                <UInput
                  v-model="newCategoryName"
                  placeholder="Например, Сварочное оборудование"
                  size="lg"
                  class="w-full"
                  @keydown.enter.prevent="createCategory"
                />

                <UButton
                  type="button"
                  color="primary"
                  size="lg"
                  icon="i-lucide-plus"
                  class="justify-center rounded-2xl"
                  :loading="isCreatingCategory"
                  :disabled="!newCategoryName.trim()"
                  @click="createCategory"
                >
                  Сохранить
                </UButton>
              </div>
            </div>

            <div class="rounded-2xl border border-default bg-neutral-50 p-4">
              <div class="space-y-2">
                <p class="text-sm font-medium text-highlighted">
                  Новая подкатегория
                </p>
                <p class="text-xs text-muted">
                  Сначала выбери категорию, затем создай в ней новую подкатегорию.
                </p>
              </div>

              <div class="mt-4 space-y-3">
                <USelect
                  v-model="newSubCategoryCategoryId"
                  :items="categories"
                  value-key="value"
                  label-key="label"
                  placeholder="Выберите категорию"
                  size="lg"
                  class="w-full"
                />

                <div class="flex flex-col gap-3 sm:flex-row">
                  <UInput
                    v-model="newSubCategoryName"
                    placeholder="Например, Инверторные сварочники"
                    size="lg"
                    class="w-full"
                    @keydown.enter.prevent="createSubCategory"
                  />

                  <UButton
                    type="button"
                    color="primary"
                    size="lg"
                    icon="i-lucide-plus"
                    class="justify-center rounded-2xl"
                    :loading="isCreatingSubCategory"
                    :disabled="!newSubCategoryName.trim() || !newSubCategoryCategoryId"
                    @click="createSubCategory"
                  >
                    Сохранить
                  </UButton>
                </div>
              </div>
            </div>
          </div>

          <div class="space-y-3">
            <div class="space-y-1">
              <p class="text-sm font-medium text-highlighted">
                Категории и подкатегории
              </p>
              <p class="text-xs text-muted">
                Категории показаны как секции. Редактировать можно только подкатегории внутри них.
              </p>
            </div>

            <div
              v-if="availableCategories.length"
              class="space-y-2"
            >
              <UAccordion
                v-model="openedCategoryValues"
                type="multiple"
                :items="categoryAccordionItems"
                :unmount-on-hide="false"
                :ui="{
                  item: 'rounded-2xl mb-2 border border-default bg-default overflow-hidden',
                  header: 'm-0',
                  trigger: 'w-full px-4 py-4',
                  body: 'px-4 pb-4 pt-1'
                }"
              >
                <template #default="{ item }">
                  <div class="flex min-w-0 items-start justify-between gap-3 text-left">
                    <div class="min-w-0 space-y-1">
                      <p class="truncate text-sm font-semibold text-highlighted">
                        {{ item.category.name }}
                      </p>
                      <p class="truncate text-xs text-muted">
                        slug: {{ item.category.slug }}
                      </p>
                    </div>

                    <div class="shrink-0 text-right">
                      <p class="text-xs text-muted">
                        Товаров: {{ item.category.productCount }}
                      </p>
                      <p class="text-xs text-muted">
                        Подкатегорий: {{ item.category.subCategories.length }}
                      </p>
                    </div>
                  </div>
                </template>

                <template #body="{ item }">
                  <div class="space-y-3">
                    <div class="flex flex-col gap-3 rounded-2xl bg-elevated/40 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div class="space-y-1">
                        <p class="text-sm font-medium text-highlighted">
                          {{ item.category.name }}
                        </p>
                        <p class="text-xs text-muted">
                          Удаление доступно только если в категории нет товаров.
                        </p>
                      </div>

                      <UButton
                        type="button"
                        color="error"
                        variant="soft"
                        icon="i-lucide-trash-2"
                        class="justify-center rounded-2xl"
                        :loading="isDeletingCategory(item.category.id)"
                        :disabled="item.category.productCount > 0 || isCreatingCategory || isCreatingSubCategory"
                        @click="deleteCategory(item.category.id)"
                      >
                        Удалить категорию
                      </UButton>
                    </div>

                    <div
                      v-if="item.category.subCategories.length"
                      class="space-y-2"
                    >
                      <div
                        v-for="subCategory in item.category.subCategories"
                        :key="subCategory.id"
                        class="rounded-2xl border border-default bg-default p-3"
                      >
                        <div
                          v-if="editingSubCategoryId === subCategory.id"
                          class="space-y-3"
                        >
                          <USelect
                            v-model="editingSubCategoryCategoryId"
                            :items="categories"
                            value-key="value"
                            label-key="label"
                            placeholder="Выберите категорию"
                            size="lg"
                            class="w-full"
                          />

                          <UInput
                            v-model="editingSubCategoryName"
                            placeholder="Название подкатегории"
                            size="lg"
                            class="w-full"
                            @keydown.enter.prevent="saveSubCategoryEdit"
                          />

                          <div class="flex flex-wrap gap-2">
                            <UButton
                              type="button"
                              color="primary"
                              icon="i-lucide-save"
                              class="rounded-2xl"
                              :loading="savingSubCategoryId === subCategory.id"
                              :disabled="!editingSubCategoryName.trim() || !editingSubCategoryCategoryId"
                              @click="saveSubCategoryEdit"
                            >
                              Сохранить
                            </UButton>

                            <UButton
                              type="button"
                              color="neutral"
                              variant="outline"
                              class="rounded-2xl"
                              :disabled="savingSubCategoryId === subCategory.id"
                              @click="cancelSubCategoryEdit"
                            >
                              Отмена
                            </UButton>
                          </div>
                        </div>

                        <div
                          v-else
                          class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div class="min-w-0 space-y-1">
                            <p class="truncate font-medium text-highlighted">
                              {{ subCategory.name }}
                            </p>
                            <p class="truncate text-xs text-muted">
                              slug: {{ subCategory.slug }}
                            </p>
                            <p class="text-xs text-muted">
                              Товаров: {{ subCategory.productCount }}
                            </p>
                          </div>

                          <div class="flex flex-wrap gap-2">
                            <UButton
                              type="button"
                              color="neutral"
                              variant="outline"
                              icon="i-lucide-pencil"
                              class="rounded-2xl"
                              @click="startSubCategoryEdit(item.category.id, subCategory.id, subCategory.name)"
                            >
                              Редактировать
                            </UButton>

                            <UButton
                              type="button"
                              color="error"
                              variant="soft"
                              icon="i-lucide-trash-2"
                              class="rounded-2xl"
                              :loading="isDeletingSubCategory(subCategory.id)"
                              :disabled="subCategory.productCount > 0"
                              @click="deleteSubCategory(subCategory.id)"
                            >
                              Удалить
                            </UButton>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div
                      v-else
                      class="rounded-2xl border border-dashed border-default p-4 text-sm text-muted"
                    >
                      В этой категории пока нет подкатегорий.
                    </div>
                  </div>
                </template>
              </UAccordion>
            </div>

            <div
              v-else
              class="rounded-2xl border border-dashed border-default p-4 text-sm text-muted"
            >
              Категории пока не созданы.
            </div>
          </div>
        </div>
      </template>
    </UModal>
  </UForm>
</template>
