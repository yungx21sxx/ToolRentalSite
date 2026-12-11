<script lang="ts" setup>
import type { ProductAdminSummaryResponse } from '#shared/types/admin/response/product-admin-summary.response'

import { computed, onMounted, ref } from 'vue'

import { useAdminCartStore } from '~/common/admin/cart.store'
import { apiFetch } from '~/common/api/client'
import { formatPrice } from '~/common/utils/prices'
import AdminProductBookingsTable from '~/modules/admin/bookings/components/AdminProductBookingsTable.vue'
import { fetchAdminProductForm } from '~/modules/admin/product-crud/api/product-crud.api'
import { useProductLabelPdf } from '../composables/useProductLabelPdf'
import AdminProductBookingsCalendar from './AdminProductBookingsCalendar.vue'
import AdminProductLabelDocument from './AdminProductLabelDocument.vue'
import AdminProductQr from './AdminProductQr.vue'
import AdminProductSaleOrders from './AdminProductSaleOrders.vue'
import AdminProductSnapshots from './AdminProductSnapshots.vue'

const props = defineProps<{
  productId: string
}>()

const channel = ref<'rent' | 'sale'>('rent')
const adminCart = useAdminCartStore()
const cartReady = ref(false)

onMounted(() => {
  cartReady.value = true
})
const labelPdf = useProductLabelPdf()
const labelRootRef = labelPdf.labelRootRef
const activeLabel = labelPdf.activeLabel
const printingLabel = labelPdf.printing

const {
  data: formData,
  pending: formPending,
  error: formError
} = await useAsyncData(
  () => `admin-product-overview-form:${props.productId}`,
  () => fetchAdminProductForm(props.productId),
  {
    watch: [() => props.productId]
  }
)

const {
  data: summaryData,
  pending: summaryPending
} = await useAsyncData(
  () => `admin-product-overview-summary:${props.productId}`,
  () => apiFetch<ProductAdminSummaryResponse>(`/api/admin/product/${props.productId}/summary`),
  {
    watch: [() => props.productId]
  }
)

const product = computed(() => formData.value?.product ?? null)
const rentalPointLabelById = computed(() => {
  return new Map((formData.value?.rentalPoints ?? []).map(point => [point.value, point.label]))
})

const subCategoryLabel = computed(() => {
  if (!product.value) {
    return '—'
  }

  const subCategory = (formData.value?.subCategories ?? []).find(item => item.value === product.value?.subCategoryId)

  return subCategory?.label || '—'
})

const stats = computed(() => {
  const summary = summaryData.value

  if (!summary) {
    return null
  }

  return channel.value === 'sale' ? summary.sale : summary.rent
})

const statItems = computed(() => {
  const summary = stats.value

  if (!summary) {
    return []
  }

  if (channel.value === 'sale') {
    return [
      { label: 'Заказов', value: String(summary.count) },
      { label: 'Единиц', value: String(summary.quantity) },
      { label: 'Заявок', value: String(summary.openCount) },
      { label: 'Выручка', value: `${formatPrice(summary.revenue)} ₽` }
    ]
  }

  return [
    { label: 'Броней', value: String(summary.count) },
    { label: 'Единиц', value: String(summary.quantity) },
    { label: 'Активных', value: String(summary.openCount) },
    { label: 'Сумма броней', value: `${formatPrice(summary.revenue)} ₽` }
  ]
})

function boolLabel(value: boolean) {
  return value ? 'Да' : 'Нет'
}

function toggleProductCart() {
  const currentProduct = product.value

  if (!currentProduct) {
    return
  }

  if (adminCart.has(props.productId)) {
    adminCart.remove(props.productId)
    return
  }

  const photo = currentProduct.photos[0]

  adminCart.add({
    productId: props.productId,
    name: currentProduct.name,
    sku: currentProduct.SKU ?? '',
    photoUrl: photo?.urlMin || photo?.urlFull || null,
    dailyPrice: currentProduct.dailyPrice,
    deposit: currentProduct.deposit,
    salePrice: currentProduct.salePrice,
    saleStock: currentProduct.saleStock,
    availableQuantity: currentProduct.rentalPoints.reduce((total, point) => {
      return point.isActive ? total + point.stockQuantity : total
    }, 0),
    salePoints: currentProduct.rentalPoints
      .filter(point => point.saleActive)
      .map(point => ({
        rentalPointId: point.rentalPointId,
        label: rentalPointLabelById.value.get(point.rentalPointId) || point.rentalPointId,
        saleStock: point.saleStock
      }))
  })
}

async function printProductLabel() {
  const currentProduct = product.value

  if (!currentProduct) {
    return
  }

  await labelPdf.printProductLabel({
    productId: props.productId,
    name: currentProduct.name,
    sku: currentProduct.SKU,
    inventoryNumber: currentProduct.InventoryNumber
  })
}
</script>

<template>
  <section class="space-y-5">
    <div
      v-if="formError"
      class="rounded-2xl border border-error/30 bg-error/5 p-5 text-sm text-error"
    >
      {{ formError.message || 'Не удалось загрузить товар.' }}
    </div>

    <template v-else-if="product">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div class="min-w-0 space-y-1">
          <h2 class="text-xl font-semibold tracking-tight text-highlighted sm:text-2xl">
            {{ product.name }}
          </h2>
          <p class="text-sm text-muted">
            {{ subCategoryLabel }}
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <UButton
            type="button"
            color="neutral"
            variant="outline"
            :icon="cartReady && adminCart.has(productId) ? 'i-lucide-check' : 'i-lucide-shopping-cart'"
            class="rounded-xl"
            @click="toggleProductCart"
          >
            {{ cartReady && adminCart.has(productId) ? 'В корзине' : 'В корзину' }}
          </UButton>
          <UButton
            :to="`/product/${productId}`"
            color="neutral"
            variant="outline"
            icon="i-lucide-external-link"
            class="rounded-xl"
          >
            На сайте
          </UButton>
          <UButton
            :to="`/admin/product/${productId}/edit`"
            color="primary"
            icon="i-lucide-pencil"
            class="rounded-xl"
          >
            Редактировать
          </UButton>
        </div>
      </div>

      <article class="rounded-2xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="grid gap-6 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
          <div class="space-y-2">
            <div class="flex flex-wrap gap-2">
              <div
                v-for="photo in product.photos.slice(0, 6)"
                :key="photo.id"
                class="size-16 overflow-hidden rounded-xl border border-default bg-elevated sm:size-20"
              >
                <img
                  :src="photo.urlMin || photo.urlFull"
                  :alt="product.name"
                  class="size-full object-cover"
                  loading="lazy"
                >
              </div>
              <div
                v-if="!product.photos.length"
                class="flex size-20 items-center justify-center rounded-xl border border-dashed border-default text-muted"
              >
                <UIcon
                  name="i-lucide-image-off"
                  class="size-6"
                />
              </div>
            </div>
            <p
              v-if="product.photos.length > 6"
              class="text-xs text-muted"
            >
              +{{ product.photos.length - 6 }} фото
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div>
              <p class="text-xs uppercase tracking-wide text-muted">
                Артикул
              </p>
              <p class="mt-1 text-sm font-medium text-highlighted">
                {{ product.SKU || '—' }}
              </p>
            </div>
            <div>
              <p class="text-xs uppercase tracking-wide text-muted">
                Инв. номер
              </p>
              <p class="mt-1 text-sm font-medium text-highlighted">
                {{ product.InventoryNumber || '—' }}
              </p>
            </div>
            <div>
              <p class="text-xs uppercase tracking-wide text-muted">
                Slug
              </p>
              <p class="mt-1 break-all text-sm font-medium text-highlighted">
                {{ product.slug || '—' }}
              </p>
            </div>
            <div>
              <p class="text-xs uppercase tracking-wide text-muted">
                Залог
              </p>
              <p class="mt-1 text-sm font-medium text-highlighted">
                {{ formatPrice(product.deposit) }} ₽
              </p>
            </div>
            <div>
              <p class="text-xs uppercase tracking-wide text-muted">
                Суточная цена
              </p>
              <p class="mt-1 text-sm font-medium text-highlighted">
                {{ formatPrice(product.dailyPrice) }} ₽
              </p>
            </div>
            <div>
              <p class="text-xs uppercase tracking-wide text-muted">
                Закупочная
              </p>
              <p class="mt-1 text-sm font-medium text-highlighted">
                {{ formatPrice(product.purchasePrice) }} ₽
              </p>
            </div>
            <div>
              <p class="text-xs uppercase tracking-wide text-muted">
                Цена продажи
              </p>
              <p class="mt-1 text-sm font-medium text-highlighted">
                {{ formatPrice(product.salePrice) }} ₽
              </p>
            </div>
            <div>
              <p class="text-xs uppercase tracking-wide text-muted">
                Остаток продажи
              </p>
              <p class="mt-1 text-sm font-medium text-highlighted">
                {{ product.saleStock }}
              </p>
            </div>
            <div>
              <p class="text-xs uppercase tracking-wide text-muted">
                Для аренды / продажи
              </p>
              <p class="mt-1 text-sm font-medium text-highlighted">
                {{ boolLabel(product.forRent) }} / {{ boolLabel(product.forSale) }}
              </p>
            </div>
          </div>
        </div>

        <div
          v-if="product.rentalPoints.length"
          class="mt-5 border-t border-default pt-4"
        >
          <p class="mb-2 text-sm font-medium text-highlighted">
            Пункты проката
          </p>
          <div class="grid gap-2 sm:grid-cols-2">
            <div
              v-for="point in product.rentalPoints"
              :key="point.rentalPointId"
              class="rounded-2xl bg-elevated/70 px-3 py-2 text-sm"
            >
              <p class="font-medium text-highlighted">
                {{ rentalPointLabelById.get(point.rentalPointId) || point.rentalPointId }}
              </p>
              <p class="mt-0.5 text-muted">
                Аренда {{ point.stockQuantity }}{{ point.isActive ? '' : ' · выкл' }}
                · продажа {{ point.saleStock }}{{ point.saleActive ? '' : ' · выкл' }}
              </p>
            </div>
          </div>
        </div>
      </article>

      <AdminProductQr
        :product-id="productId"
        :printing="printingLabel"
        @print="printProductLabel"
      />

      <div
        class="pointer-events-none fixed top-0 left-[-20000px]"
        aria-hidden="true"
      >
        <div ref="labelRootRef">
          <AdminProductLabelDocument
            v-if="activeLabel"
            :label="activeLabel"
          />
        </div>
      </div>

      <AdminProductSnapshots
        :product-id="productId"
        :rental-point-label-by-id="rentalPointLabelById"
      />

      <div class="inline-flex rounded-full bg-elevated p-0.5">
        <button
          type="button"
          class="h-8 rounded-full px-3 text-sm font-medium transition"
          :class="channel === 'rent' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-highlighted'"
          @click="channel = 'rent'"
        >
          Аренда
        </button>
        <button
          type="button"
          class="h-8 rounded-full px-3 text-sm font-medium transition"
          :class="channel === 'sale' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-highlighted'"
          @click="channel = 'sale'"
        >
          Продажи
        </button>
      </div>

      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          v-for="item in statItems"
          :key="item.label"
          class="rounded-2xl border border-default bg-default px-4 py-3 shadow-sm"
        >
          <p class="text-xs font-medium uppercase tracking-wide text-muted">
            {{ item.label }}
          </p>
          <p class="mt-1 text-lg font-semibold text-highlighted">
            {{ summaryPending ? '…' : item.value }}
          </p>
        </div>
      </div>

      <template v-if="channel === 'rent'">
        <AdminProductBookingsCalendar :product-id="productId" />
        <AdminProductBookingsTable :product-id="productId" />
      </template>

      <AdminProductSaleOrders
        v-else
        :orders="summaryData?.saleOrders ?? []"
        :done-count="summaryData?.sale.doneCount ?? 0"
      />
    </template>

    <div
      v-else-if="formPending"
      class="space-y-4"
    >
      <USkeleton class="h-10 w-64 rounded-xl" />
      <USkeleton class="h-48 w-full rounded-2xl" />
      <USkeleton class="h-64 w-full rounded-2xl" />
    </div>
  </section>
</template>
