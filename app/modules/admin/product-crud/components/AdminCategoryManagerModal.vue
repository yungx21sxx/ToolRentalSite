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

const categoryAccordionItems = computed(() => {
  return availableCategories.value.map(category => ({
    label: category.name,
    value: category.id,
    category
  }))
})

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
                :items="categoryOptions"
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

        <UAlert
          v-if="loadError"
          color="error"
          variant="soft"
          icon="i-lucide-circle-alert"
          :description="loadError"
        />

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
            v-if="isLoading"
            class="space-y-2"
          >
            <USkeleton class="h-20 w-full rounded-2xl" />
            <USkeleton class="h-20 w-full rounded-2xl" />
            <USkeleton class="h-20 w-full rounded-2xl" />
          </div>

          <div
            v-else-if="availableCategories.length"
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
                          :items="categoryOptions"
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
                            size="md"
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
                            size="md"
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
</template>
