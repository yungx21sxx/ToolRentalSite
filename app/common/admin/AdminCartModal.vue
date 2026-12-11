<script lang="ts" setup>
import type { AdminCartItem } from './cart.store'

import { useAdminCartStore } from './cart.store'

const props = defineProps<{
  pick?: boolean
}>()

const emit = defineEmits<{
  select: [item: AdminCartItem]
}>()

const open = defineModel<boolean>('open', {
  default: false
})

const adminCart = useAdminCartStore()

function choose(item: AdminCartItem) {
  emit('select', item)
  open.value = false
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Корзина"
    :description="props.pick ? 'Выберите товар для добавления.' : 'Товары, собранные со страниц карточек.'"
    :ui="{
      content: 'sm:max-w-xl',
      body: 'p-5 sm:p-6'
    }"
  >
    <template #body>
      <div
        v-if="!adminCart.count"
        class="rounded-2xl border border-dashed border-default px-4 py-8 text-center text-sm text-muted"
      >
        Пока пусто. Добавьте товар на его странице в админке.
      </div>

      <div
        v-else
        class="max-h-[55vh] space-y-2 overflow-y-auto pr-1"
      >
        <div
          v-for="item in adminCart.items"
          :key="item.productId"
          class="flex items-center gap-3 rounded-2xl border border-default bg-default px-3 py-3"
        >
          <div class="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-default bg-elevated">
            <img
              v-if="item.photoUrl"
              :src="item.photoUrl"
              :alt="item.name"
              class="size-full object-cover"
            >
            <UIcon
              v-else
              name="i-lucide-package"
              class="size-6 text-muted"
            />
          </div>

          <div class="min-w-0 flex-1">
            <NuxtLink
              v-if="!props.pick"
              :to="`/admin/product/${item.productId}`"
              class="block truncate font-medium text-highlighted hover:text-primary"
              @click="open = false"
            >
              {{ item.name }}
            </NuxtLink>
            <p
              v-else
              class="truncate font-medium text-highlighted"
            >
              {{ item.name }}
            </p>
            <p class="mt-0.5 truncate text-sm text-muted">
              Артикул: {{ item.sku || '—' }}
            </p>
          </div>

          <UButton
            v-if="props.pick"
            type="button"
            size="sm"
            color="primary"
            variant="soft"
            class="shrink-0 rounded-xl"
            @click="choose(item)"
          >
            Добавить
          </UButton>
          <UButton
            type="button"
            color="neutral"
            variant="ghost"
            icon="i-lucide-trash-2"
            square
            class="shrink-0 rounded-xl"
            aria-label="Убрать из корзины"
            @click="adminCart.remove(item.productId)"
          />
        </div>
      </div>
    </template>

    <template
      v-if="adminCart.count"
      #footer
    >
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        class="rounded-xl"
        @click="adminCart.clear()"
      >
        Очистить
      </UButton>
    </template>
  </UModal>
</template>
