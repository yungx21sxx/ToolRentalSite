<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'

import { useShopCartStore } from '~/common/stores/shop-cart'
import { useShopFavoritesStore } from '~/common/stores/shop-favorites'
import { formatPrice } from '~/common/utils/prices'
import { useProductStore } from '../stores/product'

const productStore = useProductStore()
const cartStore = useShopCartStore()
const favoritesStore = useShopFavoritesStore()
const { item } = storeToRefs(productStore)
const amount = ref(1)

const product = computed(() => {
  const value = item.value

  if (!value || !('rentStock' in value)) {
    return null
  }

  return value
})

const productKey = computed(() => product.value?.id ?? '')

const cartItem = computed(() => {
  if (!productKey.value) {
    return null
  }

  return cartStore.items.find(entry => entry.slug === productKey.value) ?? null
})

const isInCart = computed(() => Boolean(cartItem.value))
const cartAmount = computed(() => cartItem.value?.amount ?? amount.value)
const maxAmount = computed(() => Math.max(product.value?.saleStock ?? 0, 0))
const canBuy = computed(() => maxAmount.value > 0)

const totalPrice = computed(() => {
  return (product.value?.salePrice ?? 0) * amount.value
})

const isFavorite = computed(() => {
  if (!product.value) {
    return false
  }

  return favoritesStore.has(productKey.value)
})

watch(cartItem, (entry) => {
  if (entry) {
    amount.value = entry.amount
  }
}, {
  immediate: true
})

function clampAmount(value: number | null | undefined) {
  const normalizedValue = value && value > 0 ? Math.floor(value) : 1

  if (maxAmount.value < 1) {
    return 1
  }

  return Math.min(maxAmount.value, normalizedValue)
}

function syncAmount(value: number | null | undefined) {
  amount.value = clampAmount(value)
}

function handleCartAmountUpdate(value: number | null | undefined) {
  if (!product.value || !productKey.value) {
    return
  }

  const nextAmount = clampAmount(value)
  amount.value = nextAmount
  cartStore.upsertItem({
    slug: productKey.value,
    amount: nextAmount
  })
}

function addToCart() {
  if (!product.value || !canBuy.value || !productKey.value) {
    return
  }

  amount.value = clampAmount(amount.value)
  cartStore.upsertItem({
    slug: productKey.value,
    amount: amount.value
  })
}

function removeFromCart() {
  if (!productKey.value) {
    return
  }

  cartStore.removeItem(productKey.value)
}

function toggleFavorite() {
  if (!productKey.value) {
    return
  }

  favoritesStore.toggle(productKey.value)
}
</script>

<template>
  <div
    v-if="product"
    class="rounded-2xl border border-default bg-default p-4 shadow-sm sm:p-5"
  >
    <div class="space-y-4">
      <div class="space-y-1">
        <h2 class="text-xl font-semibold text-highlighted">
          Купить
        </h2>
        <p class="text-sm text-muted">
          Разовая цена, без дат и залога.
        </p>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <div class="space-y-2 text-sm">
          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Цена</span>
            <span class="font-medium text-highlighted">{{ formatPrice(product.salePrice) }} руб</span>
          </div>
          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Остаток</span>
            <span class="font-medium text-highlighted">{{ product.saleStock }} шт.</span>
          </div>
          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Количество</span>
            <span class="font-medium text-highlighted">{{ amount }} шт.</span>
          </div>
          <div class="flex items-center justify-between gap-3 border-t border-default pt-3">
            <span class="text-muted">Итого</span>
            <span class="text-lg font-semibold text-highlighted">{{ formatPrice(totalPrice) }} руб</span>
          </div>
        </div>
      </div>

      <div
        v-if="!isInCart"
        class="space-y-4"
      >
        <div class="space-y-2">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
            Количество
          </p>
          <UInputNumber
            :model-value="amount"
            :min="1"
            :max="canBuy ? maxAmount : 1"
            :step="1"
            :disabled="!canBuy"
            orientation="horizontal"
            size="md"
            class="w-full"
            @update:model-value="syncAmount"
          />
        </div>

        <UButton
          color="primary"
          size="md"
          icon="i-lucide-shopping-cart"
          class="w-full justify-center rounded-2xl"
          :disabled="!canBuy"
          @click="addToCart"
        >
          В корзину
        </UButton>
      </div>

      <div
        v-else
        class="space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <UIcon
                name="i-lucide-shopping-cart"
                class="size-4 shrink-0 text-primary"
              />
              <p class="text-sm font-medium text-highlighted">
                Товар уже в корзине
              </p>
            </div>
            <p class="text-xs text-muted">
              Можно изменить количество или сразу перейти к оформлению.
            </p>
          </div>

          <UBadge
            color="primary"
            variant="subtle"
            size="sm"
            class="shrink-0 rounded-full"
          >
            В корзине
          </UBadge>
        </div>

        <div class="space-y-2">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
            Количество в корзине
          </p>

          <div class="flex gap-2">
            <UInputNumber
              :model-value="cartAmount"
              :min="1"
              :max="canBuy ? maxAmount : 1"
              :step="1"
              orientation="horizontal"
              size="md"
              class="min-w-0 flex-1"
              @update:model-value="handleCartAmountUpdate"
            />

            <UButton
              color="neutral"
              variant="outline"
              size="md"
              square
              icon="i-lucide-trash-2"
              class="shrink-0 rounded-2xl"
              aria-label="Удалить из корзины"
              @click="removeFromCart"
            />
          </div>
        </div>

        <div class="grid gap-2 sm:grid-cols-2">
          <UButton
            color="primary"
            size="md"
            class="w-full justify-center rounded-2xl"
            :disabled="!canBuy"
            to="/shop/cart"
          >
            Перейти в корзину
          </UButton>

          <UButton
            color="primary"
            variant="outline"
            size="md"
            class="w-full justify-center rounded-2xl"
            :disabled="!canBuy"
            to="/shop/checkout"
          >
            Оформить заявку
          </UButton>
        </div>
      </div>

      <UButton
        :color="isFavorite ? 'primary' : 'neutral'"
        :variant="isFavorite ? 'soft' : 'ghost'"
        size="md"
        :icon="isFavorite ? 'i-lucide-heart-off' : 'i-lucide-heart'"
        class="w-full justify-center rounded-2xl"
        @click="toggleFavorite"
      >
        {{ isFavorite ? 'Убрать из избранного' : 'Добавить в избранное' }}
      </UButton>
    </div>
  </div>
</template>
