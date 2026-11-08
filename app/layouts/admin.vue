<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui'

import { computed, ref, watch } from 'vue'
import { useDevice } from '#imports'

import { adminNavigationItems } from '~/common/admin/navigation'

const route = useRoute()
const { isMobile } = useDevice()
const open = ref(!isMobile)

function matchesPath(to: string) {
  return route.path === to || route.path.startsWith(`${to}/`)
}

const items = computed<NavigationMenuItem[]>(() => {
  return adminNavigationItems.map((item) => {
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
  })
})

const currentSection = computed(() => {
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
    <div
      class="flex min-h-screen flex-1"
      :class="!isMobile && 'bg-neutral-50'"
    >
      <USlideover
        v-if="isMobile"
        v-model:open="open"
        side="left"
        :ui="{
          content: 'max-w-xs',
          body: 'p-4'
        }"
      >
        <template #header>
          <div class="flex min-w-0 items-center w-full justify-between gap-3">
            <NuxtLink to="/admin" class="flex min-w-0 items-center gap-3">
              <img
                src="/logo.webp"
                alt="logo"
                class="h-11 w-11"
              >

              <div class="min-w-0 text-[18px]">
                <span class="font-bold text-primary">Duck</span>/CRM
              </div>
            </NuxtLink>

            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-x"
              square
              class="rounded-full"
              aria-label="Закрыть меню"
              @click="closeSidebar"
            />
          </div>
        </template>

        <template #body>
          <div class="flex h-full flex-col gap-4">
            <UNavigationMenu
              :items="items"
              orientation="vertical"
              :ui="{ link: 'p-2 overflow-hidden rounded-xl' }"
            />

            <div class="mt-auto space-y-2">
              <UButton
                to="/"
                color="neutral"
                variant="outline"
                icon="i-lucide-house"
                block
                class="justify-center rounded-xl"
                @click="closeSidebar"
              >
                На сайт
              </UButton>
            </div>
          </div>
        </template>
      </USlideover>

      <USidebar
        v-else
        v-model:open="open"
        variant="inset"
        collapsible="offcanvas"
        side="left"
        :ui="{
          container: 'h-full'
        }"
      >
        <template #header>
          <NuxtLink to="/admin" class="flex min-w-0 items-center gap-3">
            <img
              src="/logo.webp"
              alt="logo"
              class="h-11 w-11"
            >

            <div class="min-w-0 text-[18px]">
              <span class="font-bold text-primary">Duck</span>/CRM
            </div>
          </NuxtLink>
        </template>

        <UNavigationMenu
          :items="items"
          orientation="vertical"
          :ui="{ link: 'p-1.5 overflow-hidden rounded-xl' }"
        />

        <template #footer>
          <div class="space-y-2">
            <UButton
              to="/"
              color="neutral"
              variant="outline"
              icon="i-lucide-house"
              block
              class="justify-center rounded-xl w-full"
            >
              На сайт
            </UButton>
          </div>
        </template>
      </USidebar>

      <div
        class="flex min-w-0 flex-1 flex-col overflow-hidden"
        :class="[
          isMobile
            ? 'bg-default'
            : 'bg-default lg:peer-data-[variant=floating]:my-4 peer-data-[variant=inset]:m-4 lg:peer-data-[variant=inset]:not-peer-data-[collapsible=offcanvas]:ms-0 peer-data-[variant=inset]:rounded-xl peer-data-[variant=inset]:shadow-sm peer-data-[variant=inset]:ring peer-data-[variant=inset]:ring-default'
        ]"
      >
        <div
          class="h-(--ui-header-height) flex shrink-0 items-center justify-between gap-3 px-4"
          :class="[
            isMobile
              ? 'sticky top-0 z-20 border-b border-default bg-white'
              : 'border-b border-default'
          ]"
        >
          <div class="flex min-w-0 items-center gap-3">
            <UButton
              icon="i-lucide-panel-left"
              color="neutral"
              :variant="isMobile ? 'soft' : 'ghost'"
              class="rounded-full"
              aria-label="Открыть меню"
              @click="open = !open"
            />

            <div
              class="min-w-0"
            >
              <p class="text-xs font-medium uppercase tracking-wide text-muted">
                CRM
              </p>
              <h1 class="truncate text-lg font-semibold text-highlighted">
                {{ pageTitle }}
              </h1>
            </div>
          </div>

          <div class="hidden items-center gap-2 sm:flex">
            <UButton
              to="/"
              color="neutral"
              variant="outline"
              icon="i-lucide-house"
              class="rounded-xl"
            >
              На сайт
            </UButton>
          </div>
        </div>

        <div
          class="flex-1 overflow-auto"
          :class="isMobile ? 'p-4' : 'p-4 sm:p-6'"
        >
          <slot />
        </div>
      </div>
    </div>
  </UApp>
</template>
