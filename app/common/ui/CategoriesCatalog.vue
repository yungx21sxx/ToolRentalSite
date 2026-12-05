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
    <div class="relative mb-6 overflow-hidden border-b border-default/80 bg-white">
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 bg-linear-to-b from-primary/3 via-primary/0 to-transparent"
      />

      <UContainer class="relative space-y-6 py-6 sm:space-y-8 sm:py-8">
        <UBreadcrumb
          :items="breadcrumbItems"
          color="neutral"
        />

        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
            <span class="size-1.5 rounded-full bg-primary" />
            Каталог инструмента
          </div>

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
              class="-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors"
              :class="mode === 'rent' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-950'"
              :aria-current="mode === 'rent' ? 'page' : undefined"
            >
              Аренда
            </NuxtLink>
            <NuxtLink
              to="/shop/categories"
              class="-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors"
              :class="mode === 'sale' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-950'"
              :aria-current="mode === 'sale' ? 'page' : undefined"
            >
              Покупка
            </NuxtLink>
          </nav>
        </div>

        <div class="flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center">
          <UInput
            v-model="searchQuery"
            icon="i-lucide-search"
            size="xl"
            placeholder="Поиск по категориям и подкатегориям"
            aria-label="Поиск по категориям и подкатегориям"
            :ui="{ base: 'rounded-2xl bg-white shadow-sm' }"
            class="w-full min-w-0 flex-1"
          />

          <UButton
            v-if="searchQuery"
            color="neutral"
            variant="ghost"
            size="xl"
            icon="i-lucide-x"
            class="shrink-0 justify-center rounded-2xl"
            @click="searchQuery = ''"
          >
            Сбросить
          </UButton>
        </div>
      </UContainer>
    </div>

    <UContainer class="space-y-8 lg:space-y-10">
      <div
        v-if="filteredCategories.length && isMobile"
        class="space-y-3 md:hidden"
      >
        <UAccordion
          v-model="openedCategoryValues"
          type="multiple"
          :items="mobileAccordionItems"
          :unmount-on-hide="false"
          :ui="{
            item: 'mb-1 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_8px_30px_-20px_rgba(15,23,42,0.18)]',
            header: 'm-0',
            trigger: 'w-full gap-3 bg-linear-to-br from-primary/5 via-white to-white p-4',
            body: 'p-0',
            trailingIcon: 'size-5 shrink-0 text-slate-400'
          }"
        >
          <template #default="{ item }">
            <div class="flex min-w-0 items-start gap-4 text-left">
              <span class="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-primary/10 bg-white shadow-sm">
                <img
                  :src="`/categories-icons/${item.category.slug}.svg`"
                  :alt="item.label"
                  class="size-9 object-contain"
                  loading="lazy"
                >
              </span>

              <div class="min-w-0 flex-1">
                <p class="break-words text-base font-medium leading-6 tracking-tight text-slate-900">
                  {{ item.label }}
                </p>
                <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-slate-500">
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
              class="group/catalog flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 text-sm font-medium text-primary outline-none transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
            >
              Все товары категории
              <UIcon
                name="i-lucide-arrow-up-right"
                class="size-4 shrink-0"
              />
            </NuxtLink>
            <ul
              v-if="item.category.subCategories.length"
              class="space-y-1 border-t border-slate-100 p-3"
            >
              <li
                v-for="subCategory in item.category.subCategories"
                :key="subCategory.id"
              >
                <NuxtLink
                  :to="catalogPath(item.category.slug, subCategory.slug)"
                  class="group/subcategory flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 outline-none transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:ring-2 focus-visible:ring-primary/40"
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
        class="hidden gap-5 md:grid md:grid-cols-2 xl:grid-cols-3 xl:gap-6"
      >
        <section
          v-for="category in desktopCategories"
          :key="category.id"
          class="flex min-w-0 flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_8px_30px_-20px_rgba(15,23,42,0.18)] transition-[border-color,box-shadow] duration-200 hover:border-primary/25 hover:shadow-[0_16px_40px_-24px_rgba(15,23,42,0.24)]"
        >
          <NuxtLink
            :to="catalogPath(category.slug)"
            class="group/category flex items-start gap-4 border-b border-slate-100 bg-linear-to-br from-primary/5 via-white to-white p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50 lg:p-6"
          >
            <span class="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-primary/10 bg-white shadow-sm transition-colors group-hover/category:border-primary/25 group-hover/category:bg-primary/5">
              <img
                :src="`/categories-icons/${category.slug}.svg`"
                alt=""
                class="size-9 object-contain"
                loading="lazy"
              >
            </span>

            <div class="min-w-0 flex-1">
              <h2 class="break-words text-lg font-semibold leading-6 tracking-tight text-slate-900 transition-colors group-hover/category:text-primary">
                {{ category.name }}
              </h2>
              <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-slate-500">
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
                class="group/subcategory flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 outline-none transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:ring-2 focus-visible:ring-primary/40"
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
            class="mx-3 mb-3 flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary/5 px-3 py-2 text-sm font-medium text-primary outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40"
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
            class="group/catalog mt-auto flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 text-sm font-medium text-primary outline-none transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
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
        class="rounded-2xl border border-dashed border-default bg-elevated/30 p-8 text-center"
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
