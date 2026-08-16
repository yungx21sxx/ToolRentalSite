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
const { rentalPointOptions, selectedRentalPoint, selectedRentalPointId } = storeToRefs(rentalPointStore)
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
    class="max-w-sm"
  >
    <template #header>
      <div class="flex min-w-0 w-full items-center justify-between gap-3">
        <NuxtLink
          to="/"
          class="mr-auto flex min-w-0 items-center gap-1 mr-4"
          @click="closeMenu"
        >
          <img
            src="/logo.webp"
            alt="logo"
            class="h-11 w-11"
          >

          <div class="min-w-0 text-[18px]">
            <span class="font-bold text-primary">Duck</span>/Прокат
          </div>
        </NuxtLink>

        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-x"
          square
          class="rounded-full"
          aria-label="Закрыть меню"
          @click="closeMenu"
        />
      </div>
    </template>

    <template #body>
      <div class="flex h-full flex-col gap-6">
        <div class="space-y-3">
          <p class="text-xs font-medium uppercase tracking-wide text-muted">
            Пункт проката
          </p>

          <USelect
            v-model="selectedRentalPointModel"
            :items="rentalPointOptions"
            color="neutral"
            variant="outline"
            class="w-full"
          />

          <div class="grid gap-2 sm:grid-cols-2">
            <a
              href="tel:+79892005153"
              class="group flex items-start gap-3 rounded-2xl border border-default bg-neutral-50 px-3 py-3 transition-colors hover:border-primary/25 hover:bg-primary/8"
            >
              <div class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                <UIcon
                  name="i-lucide-phone"
                  class="size-4"
                />
              </div>

              <div class="min-w-0">
                <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                  Телефон
                </p>
                <p class="mt-1 truncate text-sm font-medium text-highlighted transition-colors group-hover:text-primary">
                  +7 (989) 200-51-53
                </p>
              </div>
            </a>

            <div class="flex items-start gap-3 rounded-2xl border border-default bg-neutral-50 px-3 py-3">
              <div class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                <UIcon
                  name="i-lucide-clock-3"
                  class="size-4"
                />
              </div>

              <div class="min-w-0">
                <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                  Режим работы
                </p>
                <p class="mt-1 text-sm font-medium text-highlighted">
                  {{ selectedRentalPoint?.workHours ?? 'Ежедневно с 9:00 до 18:00' }}
                </p>
              </div>
            </div>
          </div>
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
