<script lang="ts" setup>
import { storeToRefs } from 'pinia'

import { useAuth } from '~/common/auth/useAuth'
import { useCartStore } from '../../../stores/cart'
import { useFavoritesStore } from '../../../stores/favorites'
import { useRentalPointStore } from '../../../stores/rental-point'

interface NavigationItem {
  label: string
  to: string
  icon?: string
}

const props = defineProps<{
  open: boolean
  currentPath: string
  navigationItems: NavigationItem[]
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const cartStore = useCartStore()
const favoritesStore = useFavoritesStore()
const rentalPointStore = useRentalPointStore()
const authStore = useAuth()
const { rentalPointOptions, selectedRentalPointId } = storeToRefs(rentalPointStore)
const { totalAmount: cartCount } = storeToRefs(cartStore)
const { count: favoriteCount } = storeToRefs(favoritesStore)

const isOpen = computed({
  get: () => props.open,
  set: value => emit('update:open', value)
})

const selectedRentalPointModel = computed({
  get: () => selectedRentalPointId.value ?? undefined,
  set: (value: string | number | null) => {
    if (value === null) {
      rentalPointStore.setSelectedRentalPoint(null)
      return
    }

    if (typeof value !== 'string') {
      return
    }

    rentalPointStore.setSelectedRentalPoint(value)
  }
})

function isActiveLink(to: string) {
  if (to === '/') {
    return props.currentPath === '/'
  }

  return props.currentPath.startsWith(to)
}

function closeMenu() {
  isOpen.value = false
}

function openAuthModal() {
  closeMenu()
  authStore.openAuthModal()
}
</script>

<template>
  <USlideover
    v-model:open="isOpen"
    side="left"
    title="Меню"
    description="Навигация по сайту проката"
    class="max-w-sm"
  >
    <template #body>
      <div class="flex h-full flex-col gap-6">
        <div class="rounded-2xl border border-default bg-elevated/50 p-4">
          <p class="text-sm font-medium text-highlighted">
            Прокат инструмента
          </p>
          <p class="mt-1 text-sm text-muted">
            Выберите удобную точку выдачи
          </p>

          <div class="mt-4 space-y-3">
            <USelect
              v-model="selectedRentalPointModel"
              :items="rentalPointOptions"
              color="neutral"
              variant="outline"
              class="w-full"
            />
          </div>

          <a
            href="tel:+78412454545"
            class="mt-3 block text-base font-semibold text-primary"
          >
            +7 (8412) 45-45-45
          </a>
        </div>

        <nav
          aria-label="Мобильная навигация"
          class="flex flex-col gap-2"
        >
          <UButton
            v-for="item in navigationItems"
            :key="item.to"
            :to="item.to"
            :icon="item.icon"
            color="neutral"
            :variant="isActiveLink(item.to) ? 'soft' : 'ghost'"
            block
            class="justify-start rounded-xl"
            @click="closeMenu"
          >
            {{ item.label }}
          </UButton>
        </nav>

        <div class="grid grid-cols-2 gap-2">
          <UButton
            to="/favorites"
            color="neutral"
            variant="outline"
            icon="i-lucide-heart"
            class="justify-center rounded-xl"
            @click="closeMenu"
          >
            Избранное
            <UBadge
              size="sm"
              color="neutral"
              variant="subtle"
            >
              {{ favoriteCount }}
            </UBadge>
          </UButton>
          <UButton
            to="/cart"
            color="neutral"
            variant="outline"
            icon="i-lucide-shopping-cart"
            class="justify-center rounded-xl"
            @click="closeMenu"
          >
            Корзина
            <UBadge
              size="sm"
              color="primary"
              variant="soft"
            >
              {{ cartCount }}
            </UBadge>
          </UButton>
        </div>

        <UButton
          color="primary"
          variant="solid"
          icon="i-lucide-user-round"
          block
          class="rounded-xl"
          @click="openAuthModal"
        >
          Войти в кабинет
        </UButton>
      </div>
    </template>
  </USlideover>
</template>
