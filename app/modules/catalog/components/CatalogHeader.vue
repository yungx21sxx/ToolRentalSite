<script lang="ts" setup>
import type { CatalogMode } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CatalogBreadcrumbViewItem } from '../utils/catalog-view'

import { computed } from 'vue'

import ResponsiveBreadcrumbs from '~/common/ui/ResponsiveBreadcrumbs.vue'

const props = defineProps<{
  title: string
  mode: CatalogMode
  total: number
  breadcrumbs: CatalogBreadcrumbViewItem[]
}>()

const isSale = computed(() => props.mode === 'sale')
</script>

<template>
  <div class="relative overflow-hidden border-b border-default/80 bg-white">
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 bg-linear-to-b from-primary/3 via-primary/0 to-transparent"
    />

    <UContainer class="relative space-y-6 pt-6 pb-4 sm:space-y-8 sm:pt-8">
      <ResponsiveBreadcrumbs :items="breadcrumbs" color="neutral" />

      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
            <span class="size-1.5 rounded-full bg-primary" />
            {{ isSale ? 'Каталог магазина' : 'Каталог инструмента' }}
          </div>

          <div class="space-y-2">
            <h1 class="max-w-2xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
              {{ title }}
            </h1>
            <p class="max-w-2xl text-sm leading-6 text-muted sm:text-base">
              {{ isSale
                ? 'Выберите категорию и перейдите к товарам, которые можно купить.'
                : 'Выберите, как забрать инструмент, и перейдите к подходящим товарам.' }}
            </p>
          </div>
        </div>

        <div
          class="inline-flex items-center gap-2 self-start rounded-full bg-white px-3 py-1.5 text-sm font-medium text-highlighted ring-1 ring-default"
        >
          <UIcon name="i-lucide-package-search" class="size-4 text-primary" />
          <span>Найдено: {{ total }}</span>
        </div>
      </div>

      <slot />
    </UContainer>
  </div>
</template>
