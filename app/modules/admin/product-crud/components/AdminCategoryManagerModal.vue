<script lang="ts" setup>
import type { AdminProductCategoryItem } from '#shared/types/admin/product-crud'

import { computed, ref, watch } from 'vue'
import { useDevice } from '#imports'

import { ApiError } from '~/common/api/client'
import {
  createAdminCategoryRequest,
  createAdminSubCategoryRequest,
  deleteAdminCategoryRequest,
  deleteAdminSubCategoryRequest,
  fetchAdminProductForm,
  updateAdminSubCategoryRequest
} from '../api/product-crud.api'

const props = defineProps<{
  open: boolean
  productId?: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'success': []
}>()

const { isMobile } = useDevice()

const isLoading = ref(false)
const loadError = ref('')
const isCreatingCategory = ref(false)
const isCreatingSubCategory = ref(false)
const deletingCategoryIds = ref<string[]>([])
const deletingSubCategoryIds = ref<string[]>([])
const newCategoryName = ref('')
const newSubCategoryName = ref('')
const newSubCategoryCategoryId = ref<string | undefined>(undefined)
const availableCategories = ref<AdminProductCategoryItem[]>([])
const openedCategoryValues = ref<string[]>([])
const editingSubCategoryId = ref<string | null>(null)
const editingSubCategoryName = ref('')
const editingSubCategoryCategoryId = ref<string | undefined>(undefined)
const savingSubCategoryId = ref<string | null>(null)

const modalOpen = computed({
  get: () => props.open,
  set: (value: boolean) => emit('update:open', value)
})

const categoryOptions = computed(() => {
  return availableCategories.value.map(category => ({
    value: category.id,
    label: category.name
  }))
})

function isCategoryOpen(categoryId: string) {
  return openedCategoryValues.value.includes(categoryId)
}

function toggleCategory(categoryId: string) {
  if (isCategoryOpen(categoryId)) {
    openedCategoryValues.value = openedCategoryValues.value.filter(id => id !== categoryId)
    return
  }

  openedCategoryValues.value = [...openedCategoryValues.value, categoryId]
}

function isDeletingCategory(categoryId: string) {
  return deletingCategoryIds.value.includes(categoryId)
}

function isDeletingSubCategory(subCategoryId: string) {
  return deletingSubCategoryIds.value.includes(subCategoryId)
}

function resetEditingState() {
  editingSubCategoryId.value = null
  editingSubCategoryName.value = ''
  editingSubCategoryCategoryId.value = undefined
  savingSubCategoryId.value = null
}

function updateOpenedCategories(categories: AdminProductCategoryItem[]) {
  const nextCategoryIds = categories.map(category => category.id)

  openedCategoryValues.value = openedCategoryValues.value.length
    ? openedCategoryValues.value.filter(categoryId => nextCategoryIds.includes(categoryId))
    : nextCategoryIds

  if (!openedCategoryValues.value.length) {
    openedCategoryValues.value = nextCategoryIds
  }
}

async function loadCategories() {
  isLoading.value = true
  loadError.value = ''

  try {
    const response = await fetchAdminProductForm(props.productId)

    availableCategories.value = response.categories
    updateOpenedCategories(response.categories)
  } catch (error) {
    loadError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось загрузить категории'
  } finally {
    isLoading.value = false
  }
}

async function refreshCategoriesAndNotify() {
  await loadCategories()
  emit('success')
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
    await refreshCategoriesAndNotify()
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
    await refreshCategoriesAndNotify()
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
    await refreshCategoriesAndNotify()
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
  resetEditingState()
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
    await refreshCategoriesAndNotify()
    resetEditingState()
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
    await refreshCategoriesAndNotify()

    if (editingSubCategoryId.value === subCategoryId) {
      resetEditingState()
    }
  } finally {
    deletingSubCategoryIds.value = deletingSubCategoryIds.value.filter(id => id !== subCategoryId)
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) {
      return
    }

    await loadCategories()
  }
)
</script>

<template>
  <UModal
    v-model:open="modalOpen"
    title="Управление категориями"
    :fullscreen="isMobile"
    :ui="{
      content: 'sm:max-w-xl',
      body: 'p-4 sm:p-5'
    }"
  >
    <template #body>
      <div class="min-w-0 space-y-6">
        <p class="text-sm text-muted">
          Подкатегорию можно переименовать и перенести. Удаление доступно, только если товаров нет.
        </p>

        <div class="space-y-4">
          <div class="space-y-2">
            <p class="text-sm font-medium text-highlighted">
              Новая категория
            </p>
            <div class="flex min-w-0 flex-col gap-2 sm:flex-row">
              <UInput
                v-model="newCategoryName"
                placeholder="Например, Сварочное оборудование"
                size="lg"
                class="min-w-0 w-full sm:flex-1"
                @keydown.enter.prevent="createCategory"
              />
              <UButton
                type="button"
                color="primary"
                size="lg"
                icon="i-lucide-plus"
                class="shrink-0 justify-center"
                :loading="isCreatingCategory"
                :disabled="!newCategoryName.trim()"
                @click="createCategory"
              >
                Добавить
              </UButton>
            </div>
          </div>

          <div class="space-y-2">
            <p class="text-sm font-medium text-highlighted">
              Новая подкатегория
            </p>
            <USelect
              v-model="newSubCategoryCategoryId"
              :items="categoryOptions"
              value-key="value"
              label-key="label"
              placeholder="Выберите категорию"
              size="lg"
              class="w-full"
            />
            <div class="flex min-w-0 flex-col gap-2 sm:flex-row">
              <UInput
                v-model="newSubCategoryName"
                placeholder="Например, Инверторные сварочники"
                size="lg"
                class="min-w-0 w-full sm:flex-1"
                @keydown.enter.prevent="createSubCategory"
              />
              <UButton
                type="button"
                color="primary"
                size="lg"
                icon="i-lucide-plus"
                class="shrink-0 justify-center"
                :loading="isCreatingSubCategory"
                :disabled="!newSubCategoryName.trim() || !newSubCategoryCategoryId"
                @click="createSubCategory"
              >
                Добавить
              </UButton>
            </div>
          </div>
        </div>

        <UAlert
          v-if="loadError"
          color="error"
          variant="soft"
          icon="i-lucide-circle-alert"
          :description="loadError"
        />

        <div class="min-w-0 border-t border-default pt-4">
          <p class="text-sm font-medium text-highlighted">
            Список
          </p>

          <div
            v-if="isLoading"
            class="mt-3 space-y-2"
          >
            <USkeleton class="h-10 w-full" />
            <USkeleton class="h-10 w-full" />
            <USkeleton class="h-10 w-full" />
          </div>

          <div
            v-else-if="availableCategories.length"
            class="mt-1 divide-y divide-default"
          >
            <div
              v-for="category in availableCategories"
              :key="category.id"
              class="min-w-0 py-2"
            >
              <div class="flex min-w-0 items-center gap-1">
                <button
                  type="button"
                  class="flex min-w-0 flex-1 items-center gap-2 py-2 text-left"
                  :aria-expanded="isCategoryOpen(category.id)"
                  @click="toggleCategory(category.id)"
                >
                  <UIcon
                    :name="isCategoryOpen(category.id) ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'"
                    class="size-4 shrink-0 text-muted"
                  />
                  <span class="min-w-0 flex-1 truncate text-sm font-medium text-highlighted">
                    {{ category.name }}
                  </span>
                  <span class="shrink-0 text-xs text-muted">
                    {{ category.subCategories.length }}
                  </span>
                </button>

                <UButton
                  type="button"
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-trash-2"
                  size="md"
                  square
                  aria-label="Удалить категорию"
                  :loading="isDeletingCategory(category.id)"
                  :disabled="category.productCount > 0 || isCreatingCategory || isCreatingSubCategory"
                  @click="deleteCategory(category.id)"
                />
              </div>

              <div
                v-if="isCategoryOpen(category.id)"
                class="min-w-0 pb-2 pl-6"
              >
                <p
                  v-if="!category.subCategories.length"
                  class="py-2 text-sm text-muted"
                >
                  Подкатегорий нет
                </p>

                <div
                  v-for="subCategory in category.subCategories"
                  :key="subCategory.id"
                  class="min-w-0 border-t border-default py-2 first:border-t-0"
                >
                  <div
                    v-if="editingSubCategoryId === subCategory.id"
                    class="grid min-w-0 gap-2"
                  >
                    <UInput
                      v-model="editingSubCategoryName"
                      placeholder="Название подкатегории"
                      size="md"
                      class="min-w-0 w-full"
                      @keydown.enter.prevent="saveSubCategoryEdit"
                    />
                    <USelect
                      v-model="editingSubCategoryCategoryId"
                      :items="categoryOptions"
                      value-key="value"
                      label-key="label"
                      placeholder="Категория"
                      size="md"
                      class="w-full"
                    />
                    <div class="flex gap-2">
                      <UButton
                        type="button"
                        color="primary"
                        size="sm"
                        icon="i-lucide-check"
                        class="justify-center"
                        :loading="savingSubCategoryId === subCategory.id"
                        :disabled="!editingSubCategoryName.trim() || !editingSubCategoryCategoryId"
                        @click="saveSubCategoryEdit"
                      >
                        Сохранить
                      </UButton>
                      <UButton
                        type="button"
                        color="neutral"
                        variant="ghost"
                        size="sm"
                        :disabled="savingSubCategoryId === subCategory.id"
                        @click="cancelSubCategoryEdit"
                      >
                        Отмена
                      </UButton>
                    </div>
                  </div>

                  <div
                    v-else
                    class="flex min-w-0 items-center gap-1"
                  >
                    <p class="min-w-0 flex-1 truncate text-sm text-highlighted">
                      {{ subCategory.name }}
                    </p>
                    <span class="shrink-0 text-xs text-muted">
                      {{ subCategory.productCount }}
                    </span>
                    <UButton
                      type="button"
                      color="neutral"
                      variant="ghost"
                      icon="i-lucide-pencil"
                      size="md"
                      square
                      aria-label="Редактировать подкатегорию"
                      @click="startSubCategoryEdit(category.id, subCategory.id, subCategory.name)"
                    />
                    <UButton
                      type="button"
                      color="neutral"
                      variant="ghost"
                      icon="i-lucide-trash-2"
                      size="md"
                      square
                      aria-label="Удалить подкатегорию"
                      :loading="isDeletingSubCategory(subCategory.id)"
                      :disabled="subCategory.productCount > 0"
                      @click="deleteSubCategory(subCategory.id)"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p
            v-else
            class="py-6 text-sm text-muted"
          >
            Категорий пока нет
          </p>
        </div>
      </div>
    </template>
  </UModal>
</template>
