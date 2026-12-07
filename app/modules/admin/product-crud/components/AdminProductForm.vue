<script lang="ts" setup>
import type { AdminRentalPointResponse } from '#shared/types/admin/rental-point-crud'
import type { AdminProductFormState, AdminProductFormSubmitEvent, AdminProductRentalPointState } from '../types/form'

import { storeToRefs } from 'pinia'
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { createError, navigateTo } from '#app'

import { ApiError } from '~/common/api/client'
import { useSiteStore } from '~/common/stores/site'
import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import {
  deleteAdminProductRequest,
  fetchAdminProductForm
} from '../api/product-crud.api'
import { deleteAdminRentalPointRequest, updateAdminRentalPointRequest } from '../api/rental-points.api'
import AdminProductSnapshotHistory from '../components/AdminProductSnapshotHistory.vue'
import AdminRentalPointCreateForm from '../components/AdminRentalPointCreateForm.vue'
import FileUploader from '../components/FileUploader.vue'
import { useCreateProduct } from '../composables/useCreateProduct'
import { useUpdateProduct } from '../composables/useUpdateProduct'
import { useAdminProductFormStore } from '../stores/product-form'
import { readCoordinatePair } from '../utils/coordinates'
import {
  clearProductFormDraft,
  productFormDraftKey,
  readProductFormDraft,
  writeProductFormDraft
} from '../utils/form-draft'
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
const siteStore = useSiteStore()
const createProduct = useCreateProduct()
const updateProduct = useUpdateProduct()

const isLoading = ref(false)
const isInitialized = ref(false)
const deletingRentalPointIds = ref<string[]>([])
const editingRentalPointId = ref<string | null>(null)
const savingRentalPointId = ref<string | null>(null)
const rentalPointEditError = ref('')
const rentalPointDraft = reactive({
  label: '',
  address: '',
  lat: '',
  lng: ''
})
const submitError = ref('')
const isDeleteModalOpen = ref(false)
const isRentalPointDeleteOpen = ref(false)
const rentalPointToDelete = ref<{ id: string, label: string } | null>(null)
const errorSummaryRef = ref<HTMLElement | null>(null)
const AdminProductDescriptionEditor = defineAsyncComponent(() => import('../components/AdminProductDescriptionEditor.vue'))
let stopDraftWatch: (() => void) | undefined

function draftKey() {
  return productFormDraftKey(props.mode, props.productId)
}

function stopSavingDraft() {
  stopDraftWatch?.()
  stopDraftWatch = undefined
}

function startSavingDraft() {
  stopSavingDraft()

  const key = draftKey()

  stopDraftWatch = watch(state, () => {
    writeProductFormDraft(key, state.value)
  }, { deep: true })
}

function discardDraft() {
  stopSavingDraft()
  clearProductFormDraft(draftKey())
}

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
    ? 'Карточка, фото, каналы и наличие идут сверху вниз. Сохранение закреплено внизу.'
    : 'Заполните карточку, добавьте фото и включите аренду или продажу в блоке каналов.'
})
const channelSummary = computed(() => {
  const channels = [
    state.value.forRent ? 'аренда' : '',
    state.value.forSale ? 'продажа' : ''
  ].filter(Boolean)

  if (!channels.length) {
    return 'Канал не выбран'
  }

  return `Каналы: ${channels.join(' и ')}`
})
const rentalPointDeleteOperation = computed(() => ({
  title: 'Удалить пункт проката?',
  subtitle: rentalPointToDelete.value
    ? `«${rentalPointToDelete.value.label}» удалится из системы, не только из этой карточки.`
    : 'Пункт проката будет удалён.',
  confirmText: 'Удалить точку',
  cancelText: 'Отмена',
  async onConfirm() {
    if (!rentalPointToDelete.value) {
      return
    }

    await deleteRentalPoint(rentalPointToDelete.value.id)
  }
}))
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
    discardDraft()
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

function isDeletingRentalPoint(rentalPointId: string) {
  return deletingRentalPointIds.value.includes(rentalPointId)
}

async function handleRentalPointCreated(rentalPoint: AdminRentalPointResponse) {
  productFormStore.addRentalPoint(rentalPoint)
  await siteStore.load(true)
}

function askDeleteRentalPoint(rentalPointId: string, rentalPointLabel: string) {
  rentalPointToDelete.value = {
    id: rentalPointId,
    label: rentalPointLabel
  }
  isRentalPointDeleteOpen.value = true
}

function formatRentalPointCoordinates(lat: number | null, lng: number | null) {
  if (lat === null || lng === null) {
    return 'Координаты не указаны'
  }

  return `${lat}, ${lng}`
}

function startRentalPointEdit(rentalPoint: AdminProductRentalPointState) {
  editingRentalPointId.value = rentalPoint.rentalPointId
  rentalPointDraft.label = rentalPoint.rentalPointLabel
  rentalPointDraft.address = rentalPoint.rentalPointAddress
  rentalPointDraft.lat = rentalPoint.lat === null ? '' : String(rentalPoint.lat)
  rentalPointDraft.lng = rentalPoint.lng === null ? '' : String(rentalPoint.lng)
  rentalPointEditError.value = ''
}

function cancelRentalPointEdit() {
  editingRentalPointId.value = null
  rentalPointEditError.value = ''
}

async function saveRentalPointEdit() {
  const rentalPointId = editingRentalPointId.value

  if (!rentalPointId || savingRentalPointId.value) {
    return
  }

  const coordinates = readCoordinatePair(rentalPointDraft.lat, rentalPointDraft.lng)

  if (!coordinates.ok) {
    rentalPointEditError.value = coordinates.error
    return
  }

  savingRentalPointId.value = rentalPointId
  rentalPointEditError.value = ''

  try {
    const rentalPoint = await updateAdminRentalPointRequest(rentalPointId, {
      label: rentalPointDraft.label,
      address: rentalPointDraft.address,
      lat: coordinates.lat,
      lng: coordinates.lng
    })
    productFormStore.updateRentalPoint(rentalPoint)
    editingRentalPointId.value = null
  } catch (error) {
    rentalPointEditError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось сохранить пункт проката'
  } finally {
    savingRentalPointId.value = null
  }
}

function sectionIdForField(name?: string) {
  if (name === 'descriptionHTML') {
    return 'product-description'
  }

  if (name?.startsWith('rentalPoints')) {
    return 'product-stock'
  }

  if (
    name === 'dailyPrice'
    || name === 'deposit'
    || name === 'purchasePrice'
    || name === 'forSale'
    || name === 'salePrice'
  ) {
    return 'product-channels'
  }

  return 'product-main'
}

function focusField(error: { id?: string, name?: string }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const behavior = reduceMotion ? 'auto' : 'smooth'
  const target = error.id ? document.getElementById(error.id) : null
  const visible = Boolean(target && target.getClientRects().length > 0)
  const node = visible
    ? target
    : document.getElementById(sectionIdForField(error.name))

  node?.scrollIntoView({ behavior, block: 'center' })

  if (visible && target instanceof HTMLElement) {
    target.focus()
  }
}

function onFormError() {
  nextTick(() => {
    const node = errorSummaryRef.value

    if (!node) {
      return
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    node.focus({ preventScroll: true })
    node.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start'
    })
  })
}

async function deleteRentalPoint(rentalPointId: string) {
  if (isDeletingRentalPoint(rentalPointId)) {
    return
  }

  deletingRentalPointIds.value = [...deletingRentalPointIds.value, rentalPointId]

  try {
    await deleteAdminRentalPointRequest(rentalPointId)
    productFormStore.removeRentalPoint(rentalPointId)
    await siteStore.load(true)
  } finally {
    deletingRentalPointIds.value = deletingRentalPointIds.value.filter(id => id !== rentalPointId)
  }
}

async function initializeForm() {
  isLoading.value = true
  isInitialized.value = false
  submitError.value = ''
  stopSavingDraft()

  try {
    productFormStore.clear()

    const response = await fetchAdminProductForm(
      isEditMode.value ? props.productId : undefined
    )

    productFormStore.initialize(response)

    const draft = readProductFormDraft(draftKey())

    if (draft) {
      productFormStore.restoreDraft(draft)
    }

    isInitialized.value = true
    startSavingDraft()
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

async function submit(event: AdminProductFormSubmitEvent<AdminProductFormState>) {
  submitError.value = ''

  try {
    if (isEditMode.value && props.productId) {
      const payload = productFormStore.buildUpdatePayload(props.productId)

      const response = await updateProduct.execute(payload)

      if (response?.id) {
        discardDraft()
        await navigateTo(`/admin/product/${response.id}`)
      }

      return
    }

    const payload = productFormStore.buildCreatePayload()
    const response = await createProduct.execute(payload)

    if (response?.id) {
      discardDraft()
      await navigateTo(`/admin/product/${response.id}`)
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
  stopSavingDraft()
  productFormStore.clear()
})

await initializeForm()
</script>

<template>
  <UForm
    id="admin-product-form" v-slot="{ errors }" :state="state" :validate="validateAdminProductForm"
    class="mx-auto flex w-full min-w-0 flex-col gap-6" @error="onFormError" @submit="submit"
  >
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-1">
        <h2 class="text-2xl font-semibold text-highlighted">
          {{ pageTitle }}
        </h2>
        <p class="max-w-2xl text-sm text-muted">
          {{ pageDescription }}
        </p>
      </div>

      <div v-if="isEditMode" class="flex flex-wrap gap-2">
        <AdminProductSnapshotHistory v-if="productId" :product-id="productId" />
        <UButton
          type="button" color="error" variant="ghost" icon="i-lucide-trash-2" class="justify-center"
          :disabled="isSubmitting" @click="isDeleteModalOpen = true"
        >
          Удалить товар
        </UButton>
      </div>
    </div>

    <div
      v-if="errors.length" ref="errorSummaryRef" role="alert" tabindex="-1"
      class="scroll-mb-24 rounded-2xl bg-error/10 p-4 outline-none ring ring-error/30"
      aria-labelledby="product-form-errors-title"
    >
      <h3 id="product-form-errors-title" class="text-sm font-semibold text-highlighted">
        Проверьте поля
      </h3>
      <ul class="mt-2 space-y-1">
        <li v-for="(error, index) in errors" :key="`${error.name ?? 'form'}-${index}`">
          <button
            type="button"
            class="text-left text-sm text-highlighted underline decoration-error/40 underline-offset-2"
            @click="focusField(error)"
          >
            {{ error.message }}
          </button>
        </li>
      </ul>
    </div>

    <UAlert
      v-if="submitError" color="error" variant="soft" icon="i-lucide-circle-alert" role="alert"
      :description="submitError"
    />

    <div v-if="isLoading && !isInitialized" class="space-y-4">
      <div class="h-32 animate-pulse rounded-2xl bg-elevated/40" />
      <div class="h-80 animate-pulse rounded-2xl bg-elevated/40" />
      <div class="h-72 animate-pulse rounded-2xl bg-elevated/40" />
    </div>

    <template v-else-if="isInitialized">
      <div class="min-w-0 divide-y divide-default md:divide-y-0 md:space-y-6">
        <section id="product-main" class="min-w-0 scroll-mb-24 space-y-4 max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:bg-elevated/40 md:p-4 lg:p-5">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div class="space-y-1.5">
              <h3 class="text-lg font-semibold tracking-tight text-highlighted">
                Карточка
              </h3>
              <p class="text-sm leading-relaxed text-muted">
                Название, артикул и категория на сайте.
              </p>
            </div>
            <UButton
              to="/admin/settings/categories" color="neutral" variant="ghost" icon="i-lucide-settings"
              class="justify-center" :disabled="isSubmitting"
            >
              Категории
            </UButton>
          </div>

          <div class="grid gap-4 lg:grid-cols-2">
            <UFormField label="Название" name="name" class="lg:col-span-2">
              <UInput
                v-model="state.name" placeholder="Например, Перфоратор Makita HR2470" size="md"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Артикул" name="SKU">
              <UInput v-model="state.SKU" placeholder="MAKITA-HR2470" size="md" class="w-full" />
            </UFormField>
            <UFormField label="Инвентарный номер" name="InventoryNumber">
              <UInput v-model="state.InventoryNumber" placeholder="INV-0001" size="md" class="w-full" />
            </UFormField>
            <UFormField label="Категория" name="categoryId">
              <USelect
                v-model="categoryModel" :items="categories" value-key="value" label-key="label"
                placeholder="Выберите категорию" size="md" class="w-full"
              />
            </UFormField>
            <UFormField label="Подкатегория" name="subCategoryId">
              <USelect
                v-model="subCategoryModel" :items="subCategoryOptions" value-key="value" label-key="label"
                :disabled="!state.categoryId" placeholder="Выберите подкатегорию" size="md" class="w-full"
              />
            </UFormField>
          </div>
        </section>

        <section
          id="product-description"
          class="min-w-0 scroll-mb-24 space-y-4 max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:bg-elevated/40 md:p-4 lg:p-5"
        >
          <div class="space-y-1.5">
            <h3 class="text-lg font-semibold tracking-tight text-highlighted">
              Описание
            </h3>
            <p class="text-sm leading-relaxed text-muted">
              Текст карточки на сайте.
            </p>
          </div>

          <UFormField name="descriptionHTML">
            <ClientOnly>
              <AdminProductDescriptionEditor v-model="state.descriptionHTML" />

              <template #fallback>
                <UTextarea
                  :model-value="state.descriptionHTML" autoresize :rows="8" class="w-full"
                  placeholder="Загрузка редактора..." disabled
                />
              </template>
            </ClientOnly>
          </UFormField>
        </section>

        <section id="product-photos" class="min-w-0 scroll-mb-24 max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:bg-elevated/40 md:p-4 lg:p-5">
          <FileUploader
            v-model="state.photos" :product-id="props.productId" :disabled="uploaderDisabled"
            :disabled-reason="uploaderDisabledReason"
          />
        </section>

        <section id="product-channels" class="min-w-0 scroll-mb-24 space-y-5 max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:bg-elevated/40 md:p-4 lg:p-5">
          <div class="space-y-1.5">
            <h3 class="text-lg font-semibold tracking-tight text-highlighted">
              Каналы
            </h3>
            <p class="text-sm leading-relaxed text-muted">
              Аренда, продажа или оба. Себестоимость на сайт не попадает.
            </p>
          </div>

          <div class="grid gap-0 divide-y divide-dashed divide-default lg:grid-cols-2 lg:gap-4 lg:divide-y-0">
            <div class="space-y-3 py-4 first:pt-0 last:pb-0 md:rounded-xl md:bg-default md:p-4 md:py-4">
              <label class="flex items-center justify-between gap-3">
                <span>
                  <span class="block text-sm font-medium text-highlighted">Аренда</span>
                  <span class="block text-xs text-muted">Каталог проката</span>
                </span>
                <USwitch v-model="state.forRent" />
              </label>

              <div v-show="state.forRent" class="grid gap-3 sm:grid-cols-2">
                <UFormField label="Цена за сутки" name="dailyPrice">
                  <UInputNumber v-model="state.dailyPrice" :min="0" size="md" class="w-full" />
                </UFormField>
                <UFormField label="Залог" name="deposit">
                  <UInputNumber v-model="state.deposit" :min="0" size="md" class="w-full" />
                </UFormField>
              </div>
            </div>

            <div class="space-y-3 py-4 first:pt-0 last:pb-0 md:rounded-xl md:bg-default md:p-4 md:py-4">
              <label class="flex items-center justify-between gap-3">
                <span>
                  <span class="block text-sm font-medium text-highlighted">Продажа</span>
                  <span class="block text-xs text-muted">Каталог магазина</span>
                </span>
                <USwitch v-model="state.forSale" />
              </label>

              <div v-show="state.forSale" class="grid gap-3">
                <UFormField label="Цена продажи" name="salePrice">
                  <UInputNumber v-model="state.salePrice" :min="0" size="md" class="w-full" />
                </UFormField>
              </div>
            </div>
          </div>

          <UFormField label="Себестоимость" name="purchasePrice" description="Не показывается на сайте.">
            <UInputNumber v-model="state.purchasePrice" :min="0" size="md" class="w-full max-w-sm" />
          </UFormField>
        </section>

        <section id="product-stock" class="min-w-0 scroll-mb-24 space-y-5 max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:bg-elevated/40 md:p-4 lg:p-5">
          <div class="space-y-1.5">
            <h3 class="text-lg font-semibold tracking-tight text-highlighted">
              Наличие
            </h3>
            <p class="text-sm leading-relaxed text-muted">
              Аренда и продажа считаются отдельно. Точка может быть только в прокате, только в магазине или в обоих.
            </p>
          </div>

          <AdminRentalPointCreateForm @created="handleRentalPointCreated" />

          <UFormField name="rentalPoints">
            <div class="grid divide-y divide-default md:gap-3 md:divide-y-0">
              <div
                v-for="rentalPoint in state.rentalPoints" :key="rentalPoint.rentalPointId"
                class="py-4 first:pt-0 last:pb-0 md:rounded-xl md:bg-default md:p-4 md:py-4"
              >
                <div class="flex items-start justify-between gap-3">
                  <div v-if="editingRentalPointId !== rentalPoint.rentalPointId" class="min-w-0 space-y-1">
                    <p class="font-medium text-highlighted">
                      {{ rentalPoint.rentalPointLabel }}
                    </p>
                    <p class="text-sm break-words text-muted">
                      {{ rentalPoint.rentalPointAddress }}
                    </p>
                    <p class="text-sm text-muted">
                      {{ formatRentalPointCoordinates(rentalPoint.lat, rentalPoint.lng) }}
                    </p>
                  </div>

                  <div v-else class="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
                    <UFormField label="Короткое название">
                      <UInput
                        v-model="rentalPointDraft.label" size="md" class="w-full"
                        :disabled="savingRentalPointId === rentalPoint.rentalPointId"
                      />
                    </UFormField>
                    <UFormField label="Полный адрес">
                      <UInput
                        v-model="rentalPointDraft.address" size="md" class="w-full"
                        :disabled="savingRentalPointId === rentalPoint.rentalPointId"
                      />
                    </UFormField>
                    <UFormField label="Широта">
                      <UInput
                        v-model="rentalPointDraft.lat" placeholder="45.231847" size="md" class="w-full"
                        :disabled="savingRentalPointId === rentalPoint.rentalPointId"
                      />
                    </UFormField>
                    <UFormField label="Долгота">
                      <UInput
                        v-model="rentalPointDraft.lng" placeholder="38.998182" size="md" class="w-full"
                        :disabled="savingRentalPointId === rentalPoint.rentalPointId"
                      />
                    </UFormField>
                  </div>

                  <div class="flex shrink-0 gap-1">
                    <UButton
                      v-if="editingRentalPointId !== rentalPoint.rentalPointId" type="button" color="neutral"
                      variant="ghost" icon="i-lucide-pencil" size="md" square aria-label="Изменить пункт проката"
                      :disabled="isSubmitting" @click="startRentalPointEdit(rentalPoint)"
                    />
                    <UButton
                      type="button" color="neutral" variant="ghost" icon="i-lucide-trash-2" size="md" square
                      aria-label="Удалить пункт проката" :loading="isDeletingRentalPoint(rentalPoint.rentalPointId)"
                      :disabled="isSubmitting || savingRentalPointId === rentalPoint.rentalPointId"
                      @click="askDeleteRentalPoint(rentalPoint.rentalPointId, rentalPoint.rentalPointLabel)"
                    />
                  </div>
                </div>

                <UAlert
                  v-if="editingRentalPointId === rentalPoint.rentalPointId && rentalPointEditError"
                  color="error" variant="soft" icon="i-lucide-circle-alert" class="mt-3"
                  :description="rentalPointEditError"
                />

                <div v-if="editingRentalPointId === rentalPoint.rentalPointId" class="mt-3 flex flex-wrap gap-2">
                  <UButton
                    type="button" color="primary" size="md" class="rounded-2xl"
                    :loading="savingRentalPointId === rentalPoint.rentalPointId" @click="saveRentalPointEdit"
                  >
                    Сохранить точку
                  </UButton>
                  <UButton
                    type="button" color="neutral" variant="ghost" size="md" class="rounded-2xl"
                    :disabled="savingRentalPointId === rentalPoint.rentalPointId" @click="cancelRentalPointEdit"
                  >
                    Отмена
                  </UButton>
                </div>

                <div class="mt-4 grid gap-4">
                  <div v-if="state.forRent" class="grid gap-4 sm:grid-cols-[minmax(0,12rem)_auto] sm:items-end">
                    <UFormField label="Остаток аренды" :name="`rentalPoints.${rentalPoint.rentalPointId}.stockQuantity`">
                      <UInputNumber v-model="rentalPoint.stockQuantity" :min="0" :step="1" size="md" class="w-full" />
                    </UFormField>

                    <label class="flex items-center justify-between gap-3 sm:mb-2">
                      <span class="text-sm text-highlighted">
                        Активен в прокате
                      </span>
                      <USwitch v-model="rentalPoint.isActive" />
                    </label>
                  </div>

                  <div v-if="state.forSale" class="grid gap-4 sm:grid-cols-[minmax(0,12rem)_auto] sm:items-end">
                    <UFormField label="Остаток продажи" :name="`rentalPoints.${rentalPoint.rentalPointId}.saleStock`">
                      <UInputNumber v-model="rentalPoint.saleStock" :min="0" :step="1" size="md" class="w-full" />
                    </UFormField>

                    <label class="flex items-center justify-between gap-3 sm:mb-2">
                      <span class="text-sm text-highlighted">
                        Продаётся здесь
                      </span>
                      <USwitch v-model="rentalPoint.saleActive" />
                    </label>
                  </div>

                  <p v-if="!state.forRent && !state.forSale" class="text-sm text-muted">
                    Включите аренду или продажу, чтобы указать остатки.
                  </p>
                </div>
              </div>
            </div>
          </UFormField>
        </section>
      </div>

      <div class="sticky bottom-0 z-10 border-t border-default bg-default/95 py-3 backdrop-blur">
        <div class="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p class="min-w-0 text-sm" :class="errors.length || submitError ? 'text-error' : 'text-muted'">
            {{ errors.length ? 'Есть поля с ошибками' : submitError ? 'Не удалось сохранить' : channelSummary }}
          </p>

          <div class="grid min-w-0 grid-cols-1 gap-2 sm:flex">
            <UButton type="submit" color="primary" size="md" class="justify-center rounded-2xl" :loading="isSubmitting">
              {{ submitLabel }}
            </UButton>

            <UButton to="/admin" color="neutral" variant="outline" size="md" class="justify-center rounded-2xl">
              В админку
            </UButton>
          </div>
        </div>
      </div>
    </template>

    <ConfirmOperationModal v-model:open="isDeleteModalOpen" :operation="deleteOperation" />

    <ConfirmOperationModal v-model:open="isRentalPointDeleteOpen" :operation="rentalPointDeleteOperation" />
  </UForm>
</template>
