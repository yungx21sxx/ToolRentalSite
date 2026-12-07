<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useDevice } from '#imports'

import { useSiteStore } from '../stores/site'

const MAX_VISIBLE_SUBCATEGORIES = 5

const siteStore = useSiteStore()
const { mode, rentCategories, saleCategories, isLoading } = storeToRefs(siteStore)
const searchQuery = ref('')
const openedCategoryValues = ref<string[]>([])
const expandedCategories = ref<Record<string, boolean>>({})
const { isMobile } = useDevice()

const channelCategories = computed(() => {
  const source = mode.value === 'sale' ? saleCategories.value : rentCategories.value

  return source
    .map(category => ({
      ...category,
      subCategories: category.subCategories.filter(subCategory => subCategory.productCount[mode.value] > 0)
    }))
    .filter(category => category.productCount[mode.value] > 0)
})

const breadcrumbItems = computed(() => [
  {
    label: 'Главная',
    to: mode.value === 'sale' ? '/shop' : '/',
    icon: 'i-lucide-house'
  },
  {
    label: 'Категории',
    to: mode.value === 'sale' ? '/shop/categories' : '/categories'
  }
])

const normalizedSearchQuery = computed(() => searchQuery.value.trim().toLocaleLowerCase())

const filteredCategories = computed(() => {
  if (!normalizedSearchQuery.value) {
    return channelCategories.value
  }

  return channelCategories.value
    .map((category) => {
      const categoryMatches = category.name.toLocaleLowerCase().includes(normalizedSearchQuery.value)
      const matchedSubCategories = category.subCategories.filter(subCategory =>
        subCategory.name.toLocaleLowerCase().includes(normalizedSearchQuery.value)
      )

      if (!categoryMatches && matchedSubCategories.length === 0) {
        return null
      }

      return {
        ...category,
        subCategories: categoryMatches ? category.subCategories : matchedSubCategories
      }
    })
    .filter(category => category !== null)
})

const desktopCategories = computed(() => {
  return filteredCategories.value.map((category) => {
    const isExpanded = Boolean(expandedCategories.value[category.id])

    return {
      ...category,
      isExpanded,
      visibleSubCategories: isExpanded
        ? category.subCategories
        : category.subCategories.slice(0, MAX_VISIBLE_SUBCATEGORIES)
    }
  })
})

function toggleCategory(categoryId: string) {
  expandedCategories.value[categoryId] = !expandedCategories.value[categoryId]
}

function catalogPath(categorySlug: string, subCategorySlug?: string) {
  const prefix = mode.value === 'sale' ? '/shop/catalog' : '/catalog'

  return subCategorySlug ? `${prefix}/${categorySlug}/${subCategorySlug}` : `${prefix}/${categorySlug}`
}

const mobileAccordionItems = computed(() => {
  return filteredCategories.value.map(category => ({
    value: category.slug,
    label: category.name,
    category
  }))
})

watch(
  () => [normalizedSearchQuery.value, mobileAccordionItems.value] as const,
  ([query, items]) => {
    openedCategoryValues.value = query
      ? items.map(item => item.value)
      : []
  },
  {
    immediate: true
  }
)

await siteStore.load()
</script>

<template>
  <section>
    <div class="mb-6 border-b border-default bg-white">
      <UContainer class="space-y-5 py-5">
        <UBreadcrumb
          :items="breadcrumbItems"
          color="neutral"
        />

        <div class="space-y-2">
            <h1 class="max-w-2xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
              Все категории
              <span class="text-primary">и подкатегории</span>
            </h1>
            <p class="max-w-2xl text-sm leading-6 text-muted sm:text-base">
              Выберите нужное направление и перейдите к товарам по конкретной категории или подкатегории.
            </p>
          </div>

          <nav
            class="flex border-b border-slate-200"
            aria-label="Аренда или покупка"
          >
            <NuxtLink
              to="/categories"
              class="-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors"
              :class="mode === 'rent' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-950'"
              :aria-current="mode === 'rent' ? 'page' : undefined"
            >
              Аренда
            </NuxtLink>
            <NuxtLink
              to="/shop/categories"
              class="-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors"
              :class="mode === 'sale' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-950'"
              :aria-current="mode === 'sale' ? 'page' : undefined"
            >
              Покупка
            </NuxtLink>
          </nav>

        <div class="flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-center">
          <UInput
            v-model="searchQuery"
            icon="i-lucide-search"
            size="md"
            placeholder="Поиск по категориям и подкатегориям"
            aria-label="Поиск по категориям и подкатегориям"
            :ui="{ base: 'rounded-2xl bg-white' }"
            class="w-full min-w-0 flex-1"
          />

          <UButton
            v-if="searchQuery"
            color="neutral"
            variant="ghost"
            size="md"
            icon="i-lucide-x"
            class="shrink-0 justify-center rounded-2xl"
            @click="searchQuery = ''"
          >
            Сбросить
          </UButton>
        </div>
      </UContainer>
    </div>

    <UContainer class="space-y-6">
      <div
        v-if="filteredCategories.length && isMobile"
        class="space-y-2 md:hidden"
      >
        <UAccordion
          v-model="openedCategoryValues"
          type="multiple"
          :items="mobileAccordionItems"
          :unmount-on-hide="false"
          :ui="{
            item: 'mb-2 overflow-hidden rounded-2xl border border-default bg-white',
            header: 'm-0',
            trigger: 'w-full gap-3 p-4',
            body: 'p-0',
            trailingIcon: 'size-5 shrink-0 text-slate-400'
          }"
        >
          <template #default="{ item }">
            <div class="flex min-w-0 items-center gap-4 text-left">
              <img
                :src="`/categories-icons/${item.category.slug}.svg`"
                :alt="item.label"
                class="size-8 shrink-0 object-contain"
                loading="lazy"
              >

              <div class="min-w-0 flex-1">
                <p class="break-words text-sm font-medium leading-5 text-slate-900">
                  {{ item.label }}
                </p>
                <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-slate-500">
                  <span>Подкатегорий: {{ item.category.subCategories.length }}</span>
                  <span class="inline-flex items-center gap-1.5">
                    <span class="size-1 rounded-full bg-primary/60" />
                    Товаров: {{ item.category.productCount[mode] }}
                  </span>
                </div>
              </div>
            </div>
          </template>

          <template #body="{ item }">
            <NuxtLink
              :to="catalogPath(item.category.slug)"
              :aria-label="`Все товары категории «${item.label}»`"
              class="group/catalog flex items-center justify-between gap-3 border-t border-default px-4 py-3 text-sm font-medium text-primary outline-none transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
            >
              Все товары категории
              <UIcon
                name="i-lucide-arrow-up-right"
                class="size-4 shrink-0"
              />
            </NuxtLink>
            <ul
              v-if="item.category.subCategories.length"
              class="space-y-1 border-t border-default p-3"
            >
              <li
                v-for="subCategory in item.category.subCategories"
                :key="subCategory.id"
              >
                <NuxtLink
                  :to="catalogPath(item.category.slug, subCategory.slug)"
                  class="group/subcategory flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 outline-none transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <span class="size-1.5 shrink-0 rounded-full bg-slate-300 transition-colors group-hover/subcategory:bg-primary" />
                  <span class="min-w-0 flex-1 break-words text-sm leading-5 text-slate-600 transition-colors group-hover/subcategory:text-primary">
                    {{ subCategory.name }}
                  </span>
                  <span
                    :aria-label="`Товаров: ${subCategory.productCount[mode]}`"
                    class="min-w-7 shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-center text-xs font-medium tabular-nums text-slate-500 transition-colors group-hover/subcategory:bg-primary/10 group-hover/subcategory:text-primary"
                  >
                    {{ subCategory.productCount[mode] }}
                  </span>
                  <UIcon
                    name="i-lucide-chevron-right"
                    class="size-3.5 shrink-0 text-slate-300 transition-colors group-hover/subcategory:text-primary"
                  />
                </NuxtLink>
              </li>
            </ul>
          </template>
        </UAccordion>
      </div>

      <div
        v-if="filteredCategories.length"
        class="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-3"
      >
        <section
          v-for="category in desktopCategories"
          :key="category.id"
          class="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-default bg-white"
        >
          <NuxtLink
            :to="catalogPath(category.slug)"
            class="group/category flex items-center gap-3 border-b border-default p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
          >
            <img
              :src="`/categories-icons/${category.slug}.svg`"
              alt=""
              class="size-9 shrink-0 object-contain"
              loading="lazy"
            >

            <div class="min-w-0 flex-1">
              <h2 class="break-words text-base font-semibold leading-5 text-slate-900 transition-colors group-hover/category:text-primary">
                {{ category.name }}
              </h2>
              <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-slate-500">
                <span>Подкатегорий: {{ category.subCategories.length }}</span>
                <span class="inline-flex items-center gap-1.5">
                  <span class="size-1 rounded-full bg-primary/60" />
                  Товаров: {{ category.productCount[mode] }}
                </span>
              </div>
            </div>
          </NuxtLink>

          <ul
            v-if="category.subCategories.length"
            :id="`category-subcategories-${category.id}`"
            class="flex-1 space-y-1 p-3"
          >
            <li
              v-for="subCategory in category.visibleSubCategories"
              :key="subCategory.id"
            >
              <NuxtLink
                :to="catalogPath(category.slug, subCategory.slug)"
                class="group/subcategory flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 outline-none transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <span class="size-1.5 shrink-0 rounded-full bg-slate-300 transition-colors group-hover/subcategory:bg-primary group-focus-visible/subcategory:bg-primary" />
                <span class="min-w-0 flex-1 break-words text-sm leading-5 text-slate-600 transition-colors group-hover/subcategory:text-primary group-focus-visible/subcategory:text-primary">
                  {{ subCategory.name }}
                </span>
                <span
                  :aria-label="`Товаров: ${subCategory.productCount[mode]}`"
                  class="min-w-7 shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-center text-xs font-medium tabular-nums text-slate-500 transition-colors group-hover/subcategory:bg-primary/10 group-hover/subcategory:text-primary group-focus-visible/subcategory:bg-primary/10 group-focus-visible/subcategory:text-primary"
                >
                  {{ subCategory.productCount[mode] }}
                </span>
                <UIcon
                  name="i-lucide-chevron-right"
                  class="size-3.5 shrink-0 text-slate-300 transition-colors group-hover/subcategory:text-primary group-focus-visible/subcategory:text-primary"
                />
              </NuxtLink>
            </li>
          </ul>

          <button
            v-if="category.subCategories.length > MAX_VISIBLE_SUBCATEGORIES"
            type="button"
            :aria-expanded="category.isExpanded"
            :aria-controls="`category-subcategories-${category.id}`"
            class="mx-3 mb-3 flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-primary outline-none transition-colors hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-primary/40"
            @click="toggleCategory(category.id)"
          >
            {{ category.isExpanded ? 'Свернуть список' : `Показать ещё ${category.subCategories.length - MAX_VISIBLE_SUBCATEGORIES}` }}
            <UIcon
              :name="category.isExpanded ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
              class="size-4 shrink-0"
            />
          </button>

          <NuxtLink
            :to="catalogPath(category.slug)"
            :aria-label="`Все товары категории «${category.name}»`"
            class="group/catalog mt-auto flex items-center justify-between gap-3 border-t border-default px-4 py-3 text-sm font-medium text-primary outline-none transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
          >
            Все товары категории
            <UIcon
              name="i-lucide-arrow-up-right"
              class="size-4 shrink-0 transition-transform duration-200 motion-safe:group-hover/catalog:translate-x-0.5 motion-safe:group-hover/catalog:-translate-y-0.5"
            />
          </NuxtLink>
        </section>
      </div>

      <div
        v-if="!isLoading && !filteredCategories.length"
        class="rounded-2xl border border-dashed border-default p-6 text-center"
      >
        <p class="text-base font-medium text-highlighted">
          Ничего не найдено
        </p>
        <p class="mt-2 text-sm text-muted">
          Попробуйте изменить запрос или очистить поиск.
        </p>
      </div>
    </UContainer>
  </section>
</template>
