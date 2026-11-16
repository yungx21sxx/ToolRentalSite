<script lang="ts" setup>
import { storeToRefs } from 'pinia'

import { useAuth } from '~/common/auth/useAuth'
import { useCartStore } from '../../../stores/cart'
import { useFavoritesStore } from '../../../stores/favorites'
import { useShopCartStore } from '../../../stores/shop-cart'
import { useShopFavoritesStore } from '../../../stores/shop-favorites'
import { useSiteStore } from '../../../stores/site'
import SiteModeSwitch from './SiteModeSwitch.vue'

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
const shopCartStore = useShopCartStore()
const shopFavoritesStore = useShopFavoritesStore()
const siteStore = useSiteStore()
const authStore = useAuth()
const { mode } = storeToRefs(siteStore)
const { totalAmount: rentCartCount } = storeToRefs(cartStore)
const { count: rentFavoriteCount } = storeToRefs(favoritesStore)
const { items: shopCartItems } = storeToRefs(shopCartStore)
const { count: shopFavoriteCount } = storeToRefs(shopFavoritesStore)

const isSale = computed(() => mode.value === 'sale')
const cartTo = computed(() => isSale.value ? '/shop/cart' : '/cart')
const favoritesTo = computed(() => isSale.value ? '/shop/favorites' : '/favorites')
const cartCount = computed(() => {
  if (!isSale.value) {
    return rentCartCount.value
  }

  return shopCartItems.value.reduce((total, item) => total + item.amount, 0)
})
const favoriteCount = computed(() => isSale.value ? shopFavoriteCount.value : rentFavoriteCount.value)

const messengers = [
  { title: 'MAX', image: '/max_logo.png', href: 'https://max.ru/u/f9LHodD0cOKYUrRwfnAEVq7L8Sngcwtjjl9LNnPhkvGGbeptS-lkLEvMlzw' },
  { title: 'Telegram', icon: 'i-simple-icons-telegram', href: 'https://t.me/DuckPROkat' },
  { title: 'WhatsApp', icon: 'i-simple-icons-whatsapp', href: 'https://wa.me/qr/DSC5IEGCXJ6QG1' }
]

const isOpen = computed({
  get: () => props.open,
  set: value => emit('update:open', value)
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

async function logout() {
  closeMenu()
  await authStore.logout()
  await navigateTo('/')
}
</script>

<template>
  <USlideover
    v-model:open="isOpen"
    side="left"
    class="max-w-sm"
    :ui="{
      overlay: 'bg-black/28 backdrop-blur-[2px] data-[state=open]:animate-[fade-in_260ms_ease-out] data-[state=closed]:animate-[fade-out_180ms_ease-in]',
      content: 'data-[state=open]:animate-[slide-in-from-left_420ms_cubic-bezier(0.16,1,0.3,1)] data-[state=closed]:animate-[slide-out-to-left_200ms_cubic-bezier(0.4,0,1,1)]'
    }"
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
            Режим
          </p>

          <SiteModeSwitch
            block
            @select="closeMenu"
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
          </div>

          <div class="border-t border-default/80 pt-5">
            <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              Мессенджеры
            </p>

            <div class="mt-3 flex flex-wrap gap-2">
              <a
                v-for="messenger in messengers"
                :key="messenger.title"
                :href="messenger.href"
                class="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[13px] font-medium text-highlighted ring-1 ring-inset ring-default transition-colors hover:text-primary"
              >
                <img
                  v-if="messenger.image"
                  :src="messenger.image"
                  :alt="messenger.title"
                  class="size-4 rounded-sm object-contain"
                >
                <UIcon
                  v-else-if="messenger.icon"
                  :name="messenger.icon"
                  class="size-4"
                />

                <span>{{ messenger.title }}</span>
              </a>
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
            :to="favoritesTo"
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
            :to="cartTo"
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

        <div
          v-if="authStore.isAuth"
          class="space-y-2"
        >
          <UButton
            :to="isSale ? '/shop/lk' : '/lk'"
            color="neutral"
            variant="outline"
            icon="i-lucide-user-round"
            block
            class="justify-center rounded-xl"
            @click="closeMenu"
          >
            Личный кабинет
          </UButton>

          <UButton
            v-if="authStore.isAdmin"
            to="/admin"
            color="neutral"
            variant="outline"
            icon="i-lucide-shield"
            block
            class="justify-center rounded-xl"
            @click="closeMenu"
          >
            Админка
          </UButton>

          <UButton
            color="error"
            variant="soft"
            icon="i-lucide-log-out"
            block
            class="justify-center rounded-xl"
            @click="logout"
          >
            Выйти
          </UButton>
        </div>

        <UButton
          v-else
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
