<script lang="ts" setup>
import type { AdminProductCategoryItem } from '#shared/types/admin/product-crud'

import { computed, ref } from 'vue'

import { transliterateToSlug } from '#shared/utils/slug'
import { ApiError } from '~/common/api/client'
import {
  createAdminCategoryRequest,
  createAdminSubCategoryRequest,
  deleteAdminCategoryRequest,
  deleteAdminSubCategoryRequest,
  fetchAdminProductForm,
  updateAdminCategoryRequest,
  updateAdminSubCategoryRequest
} from '~/modules/admin/product-crud/api/product-crud.api'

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
const editingCategoryId = ref<string | null>(null)
const editingCategoryName = ref('')
const savingCategoryId = ref<string | null>(null)
const editingSubCategoryId = ref<string | null>(null)
const editingSubCategoryName = ref('')
const editingSubCategoryCategoryId = ref<string | undefined>(undefined)
const savingSubCategoryId = ref<string | null>(null)

const categoryOptions = computed(() => {
  return availableCategories.value.map(category => ({
    value: category.id,
    label: category.name
  }))
})

function formedSlug(name: string) {
  const trimmed = name.trim()

  return trimmed ? transliterateToSlug(trimmed) : ''
}

const newCategorySlug = computed(() => formedSlug(newCategoryName.value))
const newSubCategorySlug = computed(() => formedSlug(newSubCategoryName.value))
const editingCategory = computed(() => {
  return availableCategories.value.find(category => category.id === editingCategoryId.value)
})
const editingCategorySlug = computed(() => {
  const category = editingCategory.value

  if (!category) {
    return ''
  }

  if (editingCategoryName.value.trim() === category.name) {
    return category.slug
  }

  return formedSlug(editingCategoryName.value)
})
const editingSubCategory = computed(() => {
  for (const category of availableCategories.value) {
    const subCategory = category.subCategories.find(item => item.id === editingSubCategoryId.value)

    if (subCategory) {
      return {
        ...subCategory,
        categoryId: category.id
      }
    }
  }

  return undefined
})
const editingSubCategorySlug = computed(() => {
  const subCategory = editingSubCategory.value

  if (!subCategory) {
    return ''
  }

  if (editingSubCategoryName.value.trim() === subCategory.name) {
    return subCategory.slug
  }

  return formedSlug(editingSubCategoryName.value)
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

function resetCategoryEditingState() {
  editingCategoryId.value = null
  editingCategoryName.value = ''
  savingCategoryId.value = null
}

function resetEditingState() {
  editingSubCategoryId.value = null
  editingSubCategoryName.value = ''
  editingSubCategoryCategoryId.value = undefined
  savingSubCategoryId.value = null
}

function updateOpenedCategories(categories: AdminProductCategoryItem[]) {
  const nextCategoryIds = categories.map(category => category.id)

  openedCategoryValues.value = openedCategoryValues.value.filter(categoryId => nextCategoryIds.includes(categoryId))
}

async function loadCategories() {
  isLoading.value = true
  loadError.value = ''

  try {
    const response = await fetchAdminProductForm()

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

async function createCategory() {
  const name = newCategoryName.value.trim()

  if (!name || isCreatingCategory.value) {
    return
  }

  isCreatingCategory.value = true

  try {
    await createAdminCategoryRequest({
      name,
      slug: newCategorySlug.value
    })
    newCategoryName.value = ''
    await loadCategories()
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
      categoryId,
      slug: newSubCategorySlug.value
    })
    newSubCategoryName.value = ''
    newSubCategoryCategoryId.value = categoryId
    await loadCategories()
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
    await loadCategories()

    if (editingCategoryId.value === categoryId) {
      resetCategoryEditingState()
    }
  } finally {
    deletingCategoryIds.value = deletingCategoryIds.value.filter(id => id !== categoryId)
  }
}

function startCategoryEdit(categoryId: string, categoryName: string) {
  resetEditingState()
  editingCategoryId.value = categoryId
  editingCategoryName.value = categoryName
}

function cancelCategoryEdit() {
  resetCategoryEditingState()
}

async function saveCategoryEdit() {
  if (
    !editingCategoryId.value
    || !editingCategoryName.value.trim()
    || savingCategoryId.value
  ) {
    return
  }

  savingCategoryId.value = editingCategoryId.value

  try {
    await updateAdminCategoryRequest({
      id: editingCategoryId.value,
      name: editingCategoryName.value.trim(),
      slug: editingCategorySlug.value
    })
    await loadCategories()
    resetCategoryEditingState()
  } finally {
    savingCategoryId.value = null
  }
}

function startSubCategoryEdit(categoryId: string, subCategoryId: string, subCategoryName: string) {
  resetCategoryEditingState()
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
      categoryId: editingSubCategoryCategoryId.value,
      slug: editingSubCategorySlug.value
    })
    await loadCategories()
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
    await loadCategories()

    if (editingSubCategoryId.value === subCategoryId) {
      resetEditingState()
    }
  } finally {
    deletingSubCategoryIds.value = deletingSubCategoryIds.value.filter(id => id !== subCategoryId)
  }
}

await loadCategories()
</script>

<template>
  <section class="space-y-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-2">
        <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          Категории
        </h2>
        <p class="max-w-2xl text-sm text-muted">
          Категорию и подкатегорию можно переименовать. Подкатегорию можно перенести. Удаление доступно, только если товаров нет.
        </p>
      </div>

      <UButton
        to="/admin/settings"
        color="neutral"
        variant="outline"
        icon="i-lucide-arrow-left"
        class="justify-center rounded-2xl"
      >
        К настройкам
      </UButton>
    </div>

    <div class="grid gap-6 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:items-start">
      <div class="space-y-4 rounded-2xl bg-elevated/40 p-4 sm:p-5">
        <div class="space-y-2">
          <p class="text-sm font-medium text-highlighted">
            Новая категория
          </p>
          <UInput
            v-model="newCategoryName"
            placeholder="Например, Сварочное оборудование"
            size="lg"
            class="w-full"
            @keydown.enter.prevent="createCategory"
          />
          <p
            v-if="newCategorySlug"
            class="truncate text-xs text-muted"
          >
            {{ newCategorySlug }}
          </p>
          <UButton
            type="button"
            color="primary"
            size="lg"
            icon="i-lucide-plus"
            class="justify-center"
            :loading="isCreatingCategory"
            :disabled="!newCategoryName.trim()"
            @click="createCategory"
          >
            Добавить
          </UButton>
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
          <UInput
            v-model="newSubCategoryName"
            placeholder="Например, Инверторные сварочники"
            size="lg"
            class="w-full"
            @keydown.enter.prevent="createSubCategory"
          />
          <p
            v-if="newSubCategorySlug"
            class="truncate text-xs text-muted"
          >
            {{ newSubCategorySlug }}
          </p>
          <UButton
            type="button"
            color="primary"
            size="lg"
            icon="i-lucide-plus"
            class="justify-center"
            :loading="isCreatingSubCategory"
            :disabled="!newSubCategoryName.trim() || !newSubCategoryCategoryId"
            @click="createSubCategory"
          >
            Добавить
          </UButton>
        </div>
      </div>

      <div class="min-w-0 rounded-2xl bg-elevated/40 p-4 sm:p-5">
        <p class="text-sm font-medium text-highlighted">
          Список
        </p>

        <UAlert
          v-if="loadError"
          color="error"
          variant="soft"
          icon="i-lucide-circle-alert"
          class="mt-3"
          :description="loadError"
        />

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
            <div
              v-if="editingCategoryId === category.id"
              class="grid min-w-0 gap-2 py-2"
            >
              <UInput
                v-model="editingCategoryName"
                placeholder="Название категории"
                size="md"
                class="min-w-0 w-full"
                @keydown.enter.prevent="saveCategoryEdit"
              />
              <p
                v-if="editingCategorySlug"
                class="truncate text-xs text-muted"
              >
                {{ editingCategorySlug }}
              </p>
              <div class="flex gap-2">
                <UButton
                  type="button"
                  color="primary"
                  size="sm"
                  icon="i-lucide-check"
                  class="justify-center"
                  :loading="savingCategoryId === category.id"
                  :disabled="!editingCategoryName.trim()"
                  @click="saveCategoryEdit"
                >
                  Сохранить
                </UButton>
                <UButton
                  type="button"
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  :disabled="savingCategoryId === category.id"
                  @click="cancelCategoryEdit"
                >
                  Отмена
                </UButton>
              </div>
            </div>

            <div
              v-else
              class="flex min-w-0 items-center gap-1"
            >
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
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-medium text-highlighted">
                    {{ category.name }}
                  </span>
                  <span class="block truncate text-xs text-muted">
                    {{ category.slug }}
                  </span>
                </span>
                <span class="shrink-0 text-xs text-muted">
                  {{ category.subCategories.length }}
                </span>
              </button>

              <UButton
                type="button"
                color="neutral"
                variant="ghost"
                icon="i-lucide-pencil"
                size="md"
                square
                aria-label="Редактировать категорию"
                @click="startCategoryEdit(category.id, category.name)"
              />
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
                  <p
                    v-if="editingSubCategorySlug"
                    class="truncate text-xs text-muted"
                  >
                    {{ editingSubCategorySlug }}
                  </p>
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
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm text-highlighted">
                      {{ subCategory.name }}
                    </p>
                    <p class="truncate text-xs text-muted">
                      {{ subCategory.slug }}
                    </p>
                  </div>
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
          v-else-if="!loadError"
          class="py-6 text-sm text-muted"
        >
          Категорий пока нет
        </p>
      </div>
    </div>
  </section>
</template>
