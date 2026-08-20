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
  <header class="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-[0_1px_0_rgba(15,23,42,0.04)] backdrop-blur-xl">
    <div
      class="border-b border-slate-200 text-slate-700"
    >
      <UContainer class="hidden min-h-12 items-center justify-between gap-4 lg:flex">
        <div class="flex min-w-0 items-center gap-2">
          <UIcon
            name="i-lucide-map-pin"
            class="size-4 shrink-0 text-primary"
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
            :icon="item.icon"
            color="neutral"
            variant="ghost"
            :class="isActiveLink(item.to)
              ? 'text-primary'
              : 'h-9 rounded-full text-slate-500 hover:bg-white hover:text-slate-950'"
          >
            {{ item.label }}
          </UButton>
        </nav>

        <div class="hidden items-center gap-3 text-sm md:flex">
          <UButton
            href="tel:+79892005153"
            color="neutral"
            size="md"
            variant="ghost"
            icon="i-lucide-phone"
            class="h-9 rounded-full bg-white px-4 text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100"
          >
            +7 (989) 200-51-53
          </UButton>
        </div>
      </UContainer>
    </div>

    <div>
      <UContainer class="flex items-center gap-3 py-3">
        <UButton
          icon="i-lucide-menu"
          color="neutral"
          variant="ghost"
          square
          class="rounded-full text-slate-700 transition hover:bg-slate-100 lg:hidden"
          aria-label="Открыть меню"
          @click="isMobileMenuOpen = true"
        />

        <NuxtLink
          to="/"
          class="mr-auto mr-4 flex min-w-0 items-center gap-3"
        >
          <img
            src="/logo.webp"
            alt="logo"
            class="h-11 w-11 rounded-2xl ring-1 ring-slate-200"
          >

          <div class="min-w-0">
            <div class="text-[18px] leading-none">
              <span class="font-bold text-primary">Duck</span><span class="text-slate-600">/Прокат</span>
            </div>
          </div>
        </NuxtLink>

        <div class="hidden flex-1 items-center gap-3 lg:flex">
          <UButton
            to="/categories"
            icon="i-lucide-layout-grid"
            color="neutral"
            variant="solid"
            class="h-10 rounded-full bg-primary-500 px-4 text-white shadow-sm transition hover:bg-primary-400"
          >
            Каталог
          </UButton>

          <button
            type="button"
            class="flex h-11 flex-1 items-center justify-between rounded-full border border-slate-200 bg-white px-2 text-left text-sm text-slate-500 transition hover:border-primary/30 hover:text-slate-900 hover:shadow-md"
            aria-label="Открыть поиск"
            @click="isSearchOpen = true"
          >
            <div class="flex min-w-0 items-center gap-3">
              <span class="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <UIcon
                  name="i-lucide-search"
                  class="size-4 shrink-0"
                />
              </span>
              <span>Поиск по товарам</span>
            </div>
          </button>
        </div>

        <div class="hidden items-center gap-1 md:flex">
          <UButton
            to="/favorites"
            color="neutral"
            variant="ghost"
            icon="i-lucide-heart"
            class="h-9 rounded-full px-3 text-slate-600 transition hover:bg-white hover:text-slate-950"
          >
            Избранное
            <UBadge
              size="sm"
              color="neutral"
              variant="subtle"
              class="rounded-full"
            >
              {{ favoriteCount }}
            </UBadge>
          </UButton>

          <UButton
            to="/cart"
            color="neutral"
            variant="ghost"
            icon="i-lucide-shopping-cart"
            class="h-9 rounded-full px-3 text-slate-600 transition hover:bg-white hover:text-slate-950"
          >
            Корзина
            <UBadge
              size="sm"
              color="primary"
              variant="soft"
              class="rounded-full"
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
              trailing-icon="i-lucide-chevron-down"
              class="h-9 rounded-full px-3 text-slate-600 transition hover:bg-white hover:text-slate-950"
            >
              {{ accountButtonLabel }}
            </UButton>
          </UDropdownMenu>

          <UButton
            v-else
            color="neutral"
            variant="ghost"
            icon="i-lucide-user-round"
            class="h-9 rounded-full px-3 text-slate-600 transition hover:bg-white hover:text-slate-950"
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
            class="relative rounded-full text-slate-700"
            aria-label="Избранное"
          >
            <UBadge
              size="sm"
              color="primary"
              variant="solid"
              class="pointer-events-none absolute -right-1 -top-1 size-5 rounded-full justify-center p-0 shadow-sm"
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
            class="relative rounded-full text-slate-700"
            aria-label="Корзина"
          >
            <UBadge
              size="sm"
              color="primary"
              variant="solid"
              class="pointer-events-none absolute -right-1 -top-1 size-5 rounded-full justify-center p-0 shadow-sm"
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
              class="rounded-full text-slate-700"
              aria-label="Кабинет"
            />
          </UDropdownMenu>

          <UButton
            v-else
            color="neutral"
            variant="ghost"
            icon="i-lucide-user-round"
            class="rounded-full text-slate-700"
            aria-label="Войти"
            @click="openAuthModal"
          />
        </div>
      </UContainer>
    </div>

    <div class="lg:hidden">
      <UContainer class="flex items-center gap-2 pb-2 pt-0">
        <UButton
          to="/categories"
          icon="i-lucide-layout-grid"
          color="neutral"
          class="rounded-full bg-primary-500 text-white shadow-sm active:bg-primary-400"
        >
          Каталог
        </UButton>

        <button
          type="button"
          class="flex h-10 flex-1 items-center justify-between rounded-full border border-slate-200 bg-white px-4 text-left text-sm text-slate-500"
          aria-label="Открыть поиск"
          @click="isSearchOpen = true"
        >
          <div class="flex min-w-0 items-center gap-2">
            <UIcon
              name="i-lucide-search"
              class="size-4 shrink-0 text-slate-400"
            />
            <span>Поиск по товарам</span>
          </div>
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
