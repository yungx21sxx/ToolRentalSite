<script lang="ts" setup>
import { computed } from 'vue'
import { SCOPES } from '#shared/auth/scopes'

import { adminNavigationGroupOrder, adminNavigationItems } from '~/common/admin/navigation'

definePageMeta({
  layout: 'admin',
  title: 'Админка',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})

const navigationGroups = computed(() => {
  return adminNavigationGroupOrder
    .map(group => ({
      label: group,
      items: adminNavigationItems.filter(item => item.group === group)
    }))
    .filter(group => group.items.length > 0)
})
</script>

<template>
  <section class="space-y-6">
    <div class="space-y-2">
      <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        Главная админки
      </h2>
      <p class="text-sm text-muted">
        Здесь собраны быстрые переходы по административным разделам. Пока доступен только стартовый сценарий создания товара.
      </p>
    </div>

    <div class="space-y-5 md:hidden">
      <section
        v-for="group in navigationGroups"
        :key="group.label"
        class="space-y-2"
      >
        <h3 class="px-1 text-xs font-medium uppercase tracking-[0.14em] text-muted">
          {{ group.label }}
        </h3>
        <div class="space-y-2">
          <NuxtLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="flex min-h-12 items-center gap-3 rounded-2xl border border-default bg-default px-3 py-2.5 shadow-sm active:bg-primary/5"
          >
            <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UIcon
                :name="item.icon"
                class="size-5"
              />
            </span>
            <span class="min-w-0 flex-1 text-[15px] font-medium leading-tight text-highlighted">
              {{ item.label }}
            </span>
            <UIcon
              name="i-lucide-chevron-right"
              class="size-4 shrink-0 text-muted"
            />
          </NuxtLink>
        </div>
      </section>
    </div>

    <div class="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-3">
      <NuxtLink
        v-for="item in adminNavigationItems"
        :key="item.to"
        :to="item.to"
        class="group rounded-2xl border border-default bg-default p-5 shadow-sm transition hover:border-primary/30 hover:bg-primary/5"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <UIcon
              :name="item.icon"
              class="size-6"
            />
          </div>
          <UIcon
            name="i-lucide-arrow-up-right"
            class="size-5 text-muted transition group-hover:text-primary"
          />
        </div>
        <h3 class="mt-4 text-lg font-semibold text-highlighted">
          {{ item.label }}
        </h3>
        <p class="mt-1.5 text-sm text-muted">
          {{ item.description }}
        </p>
      </NuxtLink>
    </div>
  </section>
</template>
