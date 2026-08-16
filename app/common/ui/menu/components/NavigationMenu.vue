<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import { navigateTo, useRoute } from '#imports'

import { useAuth } from '~/common/auth/useAuth'
import { useCartStore } from '../../../stores/cart'
import { useFavoritesStore } from '../../../stores/favorites'
import { useRentalPointStore } from '../../../stores/rental-point'
import MobileMenuSlideover from './MobileMenuSlideover.vue'
import SearchProductsModal from './SearchProductsModal.vue'

const route = useRoute()

const isSearchOpen = ref(false)
const isMobileMenuOpen = ref(false)
const cartStore = useCartStore()
const favoritesStore = useFavoritesStore()
const rentalPointStore = useRentalPointStore()
const authStore = useAuth()
const { rentalPointOptions, selectedRentalPointId } = storeToRefs(rentalPointStore)
const { totalAmount: cartCount } = storeToRefs(cartStore)
const { count: favoriteCount } = storeToRefs(favoritesStore)

const navigationItems = [
  { label: 'Главная', to: '/', icon: 'i-lucide-house' },
  { label: 'Каталог', to: '/categories', icon: 'i-lucide-layout-grid' },
  { label: 'Условия проката', to: '/rental-terms', icon: 'i-lucide-badge-help' },
  { label: 'Контакты', to: '/contacts', icon: 'i-lucide-phone' }
]

const quickCategories = [
  'Перфораторы',
  'Бензопилы',
  'Шлифмашины',
  'Лестницы'
]

const accountMenuItems = computed(() => {
  const items: Array<Record<string, unknown>> = [
    {
      label: 'Личный кабинет',
      icon: 'i-lucide-user-round',
      to: '/lk'
    }
  ]

  if (authStore.isAdmin) {
    items.push({
      label: 'Админка',
      icon: 'i-lucide-shield',
      to: '/admin'
    })
  }

  items.push(
    {
      type: 'separator' as const
    },
    {
      label: 'Выйти',
      icon: 'i-lucide-log-out',
      color: 'error' as const,
      async onSelect() {
        await authStore.logout()
        await navigateTo('/')
      }
    }
  )

  return items
})

const accountButtonLabel = computed(() => {
  return authStore.user?.name?.trim() || 'Кабинет'
})

function isActiveLink(to: string) {
  if (to === '/') {
    return route.path === '/'
  }

  return route.path.startsWith(to)
}

const selectedRentalPointModel = computed({
  get: () => selectedRentalPointId.value ?? rentalPointOptions.value[0]?.value,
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

function openAuthModal() {
  authStore.openAuthModal()
}
</script>

<template>
  <header class="sticky top-0 z-50 border-b border-default bg-white backdrop-blur">
    <div
      class="border-b border-default/70 bg-white"
    >
      <UContainer class="min-h-12 items-center justify-between gap-4 hidden lg:flex">
        <div class="flex min-w-0 items-center gap-2 text-sm text-muted">
          <UIcon
            name="i-lucide-map-pin"
            class="size-4 shrink-0"
          />
          <USelect
            v-model="selectedRentalPointModel"
            :items="rentalPointOptions"
            color="neutral"
            placeholder="Пункт проката"
            variant="ghost"
            size="sm"
            class="min-w-[240px]"
          />
        </div>

        <nav
          aria-label="Основная навигация"
          class="hidden items-center gap-1 lg:flex"
        >
          <UButton
            v-for="item in navigationItems"
            :key="item.to"
            :to="item.to"
            color="neutral"
            :variant="isActiveLink(item.to) ? 'soft' : 'ghost'"
            class="rounded-full"
          >
            {{ item.label }}
          </UButton>
        </nav>

        <div class="hidden items-center gap-3 text-sm md:flex">
          <UButton
            href="tel:+79892005153"
            color="neutral"
            size="md"
            variant="soft"
            icon="i-lucide-phone"
            class="rounded-full h-[30px]"
          >
            +7 (989) 200-51-53
          </UButton>
        </div>
      </UContainer>
    </div>

    <div
      class="bg-white"
    >
      <UContainer class="flex min-h-18 items-center gap-3 pb-1 pt-1">
        <UButton
          icon="i-lucide-menu"
          color="neutral"
          variant="ghost"
          square
          class="lg:hidden"
          aria-label="Открыть меню"
          @click="isMobileMenuOpen = true"
        />

        <NuxtLink
          to="/"
          class="mr-auto flex min-w-0 items-center gap-1 mr-4"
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

        <div class="hidden flex-1 items-center gap-3 lg:flex">
          <UButton
            to="/categories"
            icon="i-lucide-layout-grid"
            color="primary"
            variant="solid"
            class="rounded-full px-4"
          >
            Каталог
          </UButton>

          <button
            type="button"
            class="flex h-11 flex-1 items-center justify-between rounded-full border border-default bg-default px-4 text-left text-sm text-muted transition hover:border-primary/40 hover:text-highlighted"
            aria-label="Открыть поиск"
            @click="isSearchOpen = true"
          >
            <span>Поиск по товарам</span>
            <UIcon
              name="i-lucide-search"
              class="size-4 shrink-0"
            />
          </button>
        </div>

        <div class="hidden items-center gap-2 md:flex">
          <UButton
            to="/favorites"
            color="neutral"
            variant="ghost"
            icon="i-lucide-heart"
            class="rounded-full"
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
            variant="ghost"
            icon="i-lucide-shopping-cart"
            class="rounded-full"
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

          <UDropdownMenu
            v-if="authStore.isAuth"
            :items="accountMenuItems"
            :content="{
              align: 'end',
              sideOffset: 8
            }"
            :ui="{
              content: 'min-w-56 rounded-2xl'
            }"
          >
            <UButton
              color="neutral"
              variant="outline"
              icon="i-lucide-user-round"
              trailing-icon="i-lucide-chevron-down"
              class="rounded-full"
            >
              {{ accountButtonLabel }}
            </UButton>
          </UDropdownMenu>

          <UButton
            v-else
            color="neutral"
            variant="outline"
            icon="i-lucide-user-round"
            class="rounded-full"
            @click="openAuthModal"
          >
            Войти
          </UButton>
        </div>

        <div class="flex items-center gap-2 md:hidden">
          <UButton
            to="/favorites"
            color="neutral"
            variant="ghost"
            icon="i-lucide-heart"
            square
            class="relative rounded-full"
            aria-label="Избранное"
          >
            <UBadge
              size="sm"
              color="error"
              variant="solid"
              class="pointer-events-none absolute -right-1 -top-1 size-5 rounded-full justify-center p-0"
            >
              {{ favoriteCount }}
            </UBadge>
          </UButton>
          <UButton
            to="/cart"
            color="neutral"
            variant="ghost"
            icon="i-lucide-shopping-cart"
            square
            class="relative rounded-full"
            aria-label="Корзина"
          >
            <UBadge
              size="sm"
              color="error"
              variant="solid"
              class="pointer-events-none absolute -right-1 -top-1 size-5 rounded-full justify-center p-0"
            >
              {{ cartCount }}
            </UBadge>
          </UButton>

          <UDropdownMenu
            v-if="authStore.isAuth"
            :items="accountMenuItems"
            :content="{
              align: 'end',
              sideOffset: 8
            }"
            :ui="{
              content: 'min-w-56 rounded-2xl'
            }"
          >
            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-user-round"
              class="rounded-full"
              aria-label="Кабинет"
            />
          </UDropdownMenu>

          <UButton
            v-else
            color="neutral"
            variant="ghost"
            icon="i-lucide-user-round"
            aria-label="Войти"
            @click="openAuthModal"
          />
        </div>
      </UContainer>
    </div>

    <div class="bg-white lg:hidden">
      <UContainer class="flex items-center gap-2 pb-2 pt-0">
        <UButton
          to="/categories"
          icon="i-lucide-layout-grid"
          color="primary"
          class="rounded-full"
        >
          Каталог
        </UButton>

        <button
          type="button"
          class="flex h-10 flex-1 items-center justify-between rounded-full border border-default bg-default px-4 text-left text-sm text-muted"
          aria-label="Открыть поиск"
          @click="isSearchOpen = true"
        >
          <span>Поиск по каталогу</span>
          <UIcon
            name="i-lucide-search"
            class="size-4 shrink-0"
          />
        </button>
      </UContainer>
    </div>

    <SearchProductsModal
      v-model:open="isSearchOpen"
      :quick-categories="quickCategories"
    />

    <MobileMenuSlideover
      v-model:open="isMobileMenuOpen"
      :current-path="route.path"
      :navigation-items="navigationItems"
    />
  </header>
</template>
