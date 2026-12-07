<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'

import { adminNavigationItems } from '~/common/admin/navigation'

definePageMeta({
  layout: 'admin',
  title: 'Админка',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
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

    <div class="grid gap-4 grid-cols-2 xl:grid-cols-3">
      <NuxtLink
        v-for="item in adminNavigationItems"
        :key="item.to"
        :to="item.to"
        class="group rounded-2xl border border-default bg-default p-5 shadow-sm transition hover:border-primary/30 hover:bg-primary/5"
      >
        <div class="space-y-4">
          <div class="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <UIcon
              :name="item.icon"
              class="size-6"
            />
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between gap-3">
              <h3 class="text-lg font-semibold text-highlighted">
                {{ item.label }}
              </h3>
              <UIcon
                name="i-lucide-arrow-up-right"
                class="size-5 text-muted transition group-hover:text-primary"
              />
            </div>

            <p class="text-sm max-md:hidden text-muted">
              {{ item.description }}
            </p>
          </div>
        </div>
      </NuxtLink>
    </div>
  </section>
</template>
