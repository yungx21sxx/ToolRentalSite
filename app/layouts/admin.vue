<script lang="ts" setup>
import type { CommandPaletteGroup, NavigationMenuItem } from '@nuxt/ui'
import type { UserRoles } from '#shared/types/client/response/auth-user.response'

import { computed, onMounted, ref, watch } from 'vue'
import { useDevice } from '#imports'

import AdminCartModal from '~/common/admin/AdminCartModal.vue'
import AdminNotificationsSlideover from '~/common/admin/AdminNotificationsSlideover.vue'
import { useAdminCartStore } from '~/common/admin/cart.store'
import { adminNavigationGroupOrder, adminNavigationItems, adminSettingsItems } from '~/common/admin/navigation'
import { useAuth } from '~/common/auth/useAuth'
import AuthModal from '~/modules/auth/components/AuthModal.vue'

const route = useRoute()
const auth = useAuth()
const { isMobile } = useDevice()

const roleLabels: Record<UserRoles, string> = {
  Admin: 'Администратор',
  Employee: 'Сотрудник',
  User: 'Пользователь'
}

const userName = computed(() => {
  const current = auth.user

  if (!current) {
    return ''
  }

  return [current.name, current.surname].filter(Boolean).join(' ').trim() || current.phone
})

const userMeta = computed(() => {
  const current = auth.user

  if (!current) {
    return ''
  }

  return [roleLabels[current.role], current.phone].filter(Boolean).join(' · ')
})

const userInitials = computed(() => {
  const current = auth.user

  if (!current) {
    return ''
  }

  const letters = [current.name, current.surname]
    .map(part => part?.trim().charAt(0))
    .filter(Boolean)
    .join('')

  return letters.slice(0, 2).toUpperCase() || current.phone.slice(0, 2)
})
const open = ref(!isMobile)
const searchOpen = ref(false)
const cartOpen = ref(false)
const notificationsOpen = ref(false)
const cartReady = ref(false)
const adminCart = useAdminCartStore()

onMounted(() => {
  cartReady.value = true
})

const commandGroups = computed<CommandPaletteGroup[]>(() => {
  const actions = [
    {
      label: 'Создать бронь',
      icon: 'i-lucide-calendar-plus',
      to: '/admin/bookings/create'
    },
    {
      label: 'Создать пользователя',
      icon: 'i-lucide-user-plus',
      to: '/admin/users/create'
    },
    {
      label: 'Создать товар',
      icon: 'i-lucide-package-plus',
      to: '/admin/product/create'
    },
    {
      label: 'Создать продажу',
      icon: 'i-lucide-receipt',
      to: '/admin/sales/create'
    }
  ]
  const actionPaths = new Set(actions.map(action => action.to))
  const pages = [
    {
      label: 'Главная',
      icon: 'i-lucide-layout-dashboard',
      to: '/admin'
    },
    ...adminNavigationItems.flatMap((item) => {
      if (!item.children?.length) {
        return actionPaths.has(item.to)
          ? []
          : [{
              label: item.label,
              description: item.description,
              icon: item.icon,
              to: item.to
            }]
      }

      return item.children
        .filter(child => !actionPaths.has(child.to))
        .map(child => ({
          label: `${item.label} / ${child.label}`,
          icon: child.icon,
          to: child.to
        }))
    }),
    ...adminSettingsItems.map(item => ({
      label: `Настройки / ${item.label}`,
      description: item.description,
      icon: item.icon,
      to: item.to
    })),
    {
      label: 'На сайт',
      icon: 'i-lucide-house',
      to: '/'
    }
  ]

  return [
    {
      id: 'actions',
      label: 'Действия',
      items: actions
    },
    {
      id: 'pages',
      label: 'Страницы',
      items: pages
    }
  ]
})

function matchesPath(to: string) {
  return route.path === to || route.path.startsWith(`${to}/`)
}

function toNavigationItem(item: typeof adminNavigationItems[number]): NavigationMenuItem {
  const children = item.children?.map(child => ({
    label: child.label,
    icon: child.icon,
    to: child.to,
    active: matchesPath(child.to)
  }))
  const childActive = children?.some(child => child.active) ?? false

  return {
    label: item.label,
    icon: item.icon,
    to: children?.length ? undefined : item.to,
    type: children?.length ? 'trigger' as const : undefined,
    defaultOpen: childActive || Boolean(children?.length),
    active: childActive || matchesPath(item.to),
    children
  }
}

const items = computed<NavigationMenuItem[][]>(() => {
  return adminNavigationGroupOrder.map((group) => {
    return [
      {
        label: group,
        type: 'label' as const
      },
      ...adminNavigationItems
        .filter(item => item.group === group)
        .map(item => toNavigationItem(item))
    ]
  })
})

const currentSection = computed(() => {
  const settingsSection = adminSettingsItems.find(item => route.path === item.to)

  if (settingsSection) {
    return settingsSection
  }

  for (const item of adminNavigationItems) {
    const child = item.children?.find(child => matchesPath(child.to))

    if (child) {
      return child
    }

    if (matchesPath(item.to)) {
      return item
    }
  }

  return undefined
})

const pageTitle = computed(() => currentSection.value?.label ?? 'Панель управления')

function closeSidebar() {
  open.value = false
}

watch(
  () => route.path,
  () => {
    if (isMobile) {
      closeSidebar()
    }
  }
)
</script>

<template>
  <UApp>
    <div class="flex min-h-screen flex-1" :class="!isMobile && 'bg-neutral-50'">
      <USlideover
        v-if="isMobile" v-model:open="open" side="left" :ui="{
          content: 'max-w-sm bg-neutral-50',
          header: 'bg-neutral-50',
          body: 'bg-neutral-50 p-4'
        }"
      >
        <template #header>
          <div class="flex min-w-0 items-center w-full justify-between gap-3">
            <NuxtLink to="/admin" class="flex min-w-0 items-center gap-3">
              <img src="/logo.webp" alt="logo" class="h-11 w-11">

              <div class="min-w-0 text-[18px]">
                <span class="font-bold text-primary">Duck</span>/CRM
              </div>
            </NuxtLink>

            <UButton
              color="neutral" variant="ghost" icon="i-lucide-x" square class="rounded-full"
              aria-label="Закрыть меню" @click="closeSidebar"
            />
          </div>
        </template>

        <template #body>
          <div class="flex h-full flex-col gap-4">
            <div v-if="auth.user" class="rounded-xl border border-default bg-white px-2.5 py-2">
              <UUser
                :name="userName" :description="userMeta" :avatar="{ text: userInitials }" size="md" :ui="{
                  root: 'min-w-0',
                  wrapper: 'min-w-0',
                  name: 'truncate',
                  description: 'truncate'
                }"
              />
            </div>

            <UNavigationMenu
              :items="items" orientation="vertical"
              :ui="{ link: 'p-2 overflow-hidden rounded-xl', separator: 'hidden' }"
            />

            <div class="mt-auto">
              <UButton
                to="/" color="neutral" variant="outline" icon="i-lucide-house" block
                class="justify-center rounded-xl" @click="closeSidebar"
              >
                На сайт
              </UButton>
            </div>
          </div>
        </template>
      </USlideover>

      <USidebar
        v-else v-model:open="open" variant="inset" collapsible="offcanvas" side="left" :ui="{
          container: 'h-full'
        }"
      >
        <template #header>
          <NuxtLink to="/admin" class="flex min-w-0 items-center gap-3">
            <img src="/logo.webp" alt="logo" class="h-11 w-11">

            <div class="min-w-0 text-[18px]">
              <span class="font-bold text-primary">Duck</span>/CRM
            </div>
          </NuxtLink>
        </template>

        <UNavigationMenu
          :items="items" orientation="vertical"
          :ui="{ link: 'px-1.5 overflow-hidden rounded-xl', separator: 'hidden' }"
        />

        <template #footer>
          <UButton
            to="/" color="neutral" variant="outline" icon="i-lucide-house" block
            class="w-full justify-center rounded-xl"
          >
            На сайт
          </UButton>
        </template>
      </USidebar>

      <div class="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
        <div
          class="fixed top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4"
          :class="!isMobile && open ? 'right-0 left-64' : 'inset-x-0'"
        >
          <div class="flex min-w-0 items-center gap-3">
            <UButton
              icon="i-lucide-panel-left" color="neutral" :variant="isMobile ? 'soft' : 'ghost'"
              class="rounded-full" aria-label="Открыть меню" @click="open = !open"
            />

            <div class="min-w-0">
              <p class="text-xs font-medium uppercase tracking-wide text-muted">
                CRM
              </p>
              <h1 class="truncate text-lg font-semibold text-highlighted">
                {{ pageTitle }}
              </h1>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-1">
            <button
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-full text-sm text-muted transition hover:bg-neutral-100 hover:text-highlighted"
              :class="isMobile ? 'size-9' : 'h-9 px-3'"
              aria-label="Уведомления"
              @click="notificationsOpen = true"
            >
              <UIcon
                name="i-lucide-bell"
                class="size-4 shrink-0"
              />
              <span v-if="!isMobile">Уведомления</span>
            </button>

            <button
              type="button"
              class="relative inline-flex items-center justify-center gap-2 rounded-full text-sm text-muted transition hover:bg-neutral-100 hover:text-highlighted"
              :class="isMobile ? 'size-9' : 'h-9 px-3'"
              aria-label="Корзина"
              @click="cartOpen = true"
            >
              <UIcon
                name="i-lucide-shopping-cart"
                class="size-4 shrink-0"
              />
              <span v-if="!isMobile">Корзина</span>
              <span
                v-if="cartReady && adminCart.count"
                class="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white"
              >
                {{ adminCart.count }}
              </span>
            </button>

            <button
              type="button"
              class="inline-flex xl:w-[400px] items-center justify-center xl:justify-start gap-2 rounded-full bg-neutral-100 text-sm text-muted transition hover:bg-neutral-200/80 hover:text-highlighted"
              :class="isMobile ? 'size-9' : 'h-9 ps-3 pe-2'" aria-label="Команды" @click="searchOpen = true"
            >
              <UIcon name="i-lucide-search" class="size-4 shrink-0" />
              <span v-if="!isMobile">Команды</span>
              <span v-if="!isMobile" class="ms-1 flex items-center gap-0.5">
                <UKbd value="meta" />
                <UKbd value="K" />
              </span>
            </button>

            <UButton
              to="/" color="neutral" variant="ghost" trailing-icon="i-lucide-arrow-up-right"
              class="hidden rounded-full px-2.5 text-muted sm:inline-flex"
            >
              На сайт
            </UButton>

            <div
              v-if="!isMobile && auth.user"
              class="ms-2 flex min-w-0 items-center gap-2.5 border-s border-default ps-3"
            >
              <UAvatar :text="userInitials" size="sm" color="primary" />
              <div class="min-w-0 leading-tight">
                <p class="max-w-40 truncate text-sm font-medium text-highlighted">
                  {{ userName }}
                </p>
                <p class="max-w-40 truncate text-xs text-muted">
                  {{ userMeta }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div class="min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pt-20 pb-4 sm:px-6 sm:pb-6">
          <slot />
        </div>
      </div>
    </div>

    <UDashboardSearch
      v-model:open="searchOpen" :groups="commandGroups" :color-mode="false" preserve-group-order
      placeholder="Страница или действие..." title="Команды" description="Переходы по разделам и быстрые действия"
    />
    <AdminNotificationsSlideover v-model:open="notificationsOpen" />
    <AdminCartModal v-model:open="cartOpen" />
    <AuthModal />
  </UApp>
</template>
