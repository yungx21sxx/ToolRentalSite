<script lang="ts" setup>
import { computed, ref } from 'vue'

import { useSiteStore } from '~/common/stores/site'
import SearchProductsModal from '~/common/ui/menu/components/SearchProductsModal.vue'
import YMapsModal from '~/common/ui/YMapsModal.vue'
import { buildMainPageHighlights } from '~/modules/main-page/highlights'

const siteStore = useSiteStore()

const heroBackgroundIcons = [
  {
    slug: 'elektroinstrumenty_',
    alt: 'Электроинструменты',
    class: 'left-[-1rem] top-[2.5rem] size-12 -rotate-12 opacity-[0.11] sm:left-[4%] sm:size-14 lg:size-16',
    style: '--duration: 7s; --delay: -2s;'
  },
  {
    slug: 'sadovaya_tekhnika',
    alt: 'Садовая техника',
    class: 'right-[6%] top-[2rem] size-10 rotate-12 opacity-[0.1] sm:size-12 lg:size-14',
    style: '--duration: 9s; --delay: -6s;'
  },
  {
    slug: 'izmeritelnye_instrumenty',
    alt: 'Измерительные инструменты',
    class: 'left-[10%] top-[8rem] size-9 rotate-6 opacity-[0.08] sm:left-[18%] sm:size-11 lg:size-12',
    style: '--duration: 7.5s; --delay: -4s;'
  },
  {
    slug: 'teplovye_pushki',
    alt: 'Тепловые пушки',
    class: 'right-[14%] top-[7rem] size-11 -rotate-6 opacity-[0.08] sm:size-12 lg:size-14',
    style: '--duration: 8.5s; --delay: -8s;'
  },
  {
    slug: 'shlifovalnoe_oborudovanie',
    alt: 'Шлифовальное оборудование',
    class: 'left-[4%] top-[13rem] size-10 rotate-[14deg] opacity-[0.08] sm:left-[8%] sm:size-12 lg:size-14',
    style: '--duration: 8s; --delay: -1s;'
  },
  {
    slug: 'kompressory_i_nasosy',
    alt: 'Компрессоры и насосы',
    class: 'right-[20%] top-[12rem] size-10 -rotate-[10deg] opacity-[0.06] sm:size-11 lg:size-12',
    style: '--duration: 8.8s; --delay: -5s;'
  },
  {
    slug: 'stanki',
    alt: 'Станки',
    class: 'left-[28%] top-[3rem] hidden size-9 rotate-3 opacity-[0.10] md:block lg:size-10',
    style: '--duration: 7.8s; --delay: -7s;'
  },
  {
    slug: 'svarka_i_payka',
    alt: 'Сварка и пайка',
    class: 'left-[34%] top-[11rem] hidden size-10 -rotate-[8deg] opacity-[0.08] sm:block lg:size-12',
    style: '--duration: 9.5s; --delay: -10s;'
  },
  {
    slug: 'elektrostantsii_',
    alt: 'Электростанции',
    class: 'right-[30%] top-[4rem] hidden size-10 rotate-[10deg] opacity-[0.08] sm:block lg:size-12',
    style: '--duration: 8.2s; --delay: -9s;'
  },
  {
    slug: 'lesa_i_opalubka',
    alt: 'Леса и опалубка',
    class: 'left-[22%] top-[15rem] hidden size-9 -rotate-[5deg] opacity-[0.08] md:block lg:size-10',
    style: '--duration: 9.2s; --delay: -3s;'
  },
  {
    slug: 'moyka_i_uborka',
    alt: 'Мойка и уборка',
    class: 'right-[8%] top-[15rem] size-10 rotate-[8deg] opacity-[0.08] sm:size-11 lg:size-12',
    style: '--duration: 8s; --delay: -11s;'
  },
  {
    slug: 'oborudovanie_dlya_betona',
    alt: 'Оборудование для бетона',
    class: 'left-[42%] top-[2rem] hidden size-9 opacity-[0.08] lg:block',
    style: '--duration: 8.6s; --delay: -12s;'
  },
  {
    slug: 'podyemnoe_oborudovanie',
    alt: 'Подъемное оборудование',
    class: 'right-[40%] top-[13rem] hidden size-9 -rotate-[12deg] opacity-[0.08] md:block lg:size-10',
    style: '--duration: 10s; --delay: -13s;'
  }
]

const heroHighlights = computed(() => {
  return buildMainPageHighlights(siteStore.deliverySettings)
})
const selectedHighlight = ref('')
const activeHighlightLabel = computed(() => {
  return selectedHighlight.value || heroHighlights.value[0]?.label || ''
})
const selectedHighlightItem = computed(() => {
  return heroHighlights.value.find(highlight => highlight.label === activeHighlightLabel.value) ?? heroHighlights.value[0]
})
const selectedHighlightDescription = computed(() => selectedHighlightItem.value?.description ?? '')

const isSearchOpen = ref(false)
const isMapOpen = ref(false)
</script>

<template>
  <section class="relative overflow-hidden bg-white">
    <div class="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        class="absolute left-[-9rem] top-[-7rem] size-72 rounded-full bg-[radial-gradient(circle_at_center,color-mix(in_srgb,var(--color-primary-400)_28%,transparent),transparent_72%)] blur-3xl sm:left-[-6rem] sm:top-[-5rem] sm:size-96"
      />
      <div
        class="absolute right-[-8rem] top-[1rem] size-64 rounded-full bg-[radial-gradient(circle_at_center,color-mix(in_srgb,var(--color-primary-300)_24%,transparent),transparent_70%)] blur-3xl sm:right-[-4rem] sm:top-[0rem] sm:size-80"
      />
      <div
        class="absolute left-[20%] top-[8rem] size-60 rounded-full bg-[radial-gradient(circle_at_center,color-mix(in_srgb,var(--color-primary-500)_12%,transparent),transparent_72%)] blur-3xl sm:left-[28%] sm:top-[6rem] sm:size-80"
      />
      <div
        class="absolute bottom-[-9rem] right-[8%] size-72 rounded-full bg-[radial-gradient(circle_at_center,color-mix(in_srgb,var(--color-primary-600)_18%,transparent),transparent_72%)] blur-3xl sm:bottom-[-6rem] sm:right-[16%] sm:size-[26rem]"
      />
      <div
        class="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.58),rgba(255,255,255,0.38)_38%,rgba(255,255,255,0.68))]"
      />
    </div>

    <div class="pointer-events-none absolute inset-0">
      <img
        v-for="icon in heroBackgroundIcons" :key="icon.slug" :src="`/categories-icons/${icon.slug}.svg`"
        :alt="icon.alt" class="hero-floating-icon absolute object-contain" :class="icon.class" :style="icon.style"
        aria-hidden="true"
      >
    </div>

    <UContainer class="relative py-14 sm:py-18 lg:py-18">
      <div class="flex max-w-4xl flex-col items-start text-left">
        <div
          class="mb-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-emerald-600 ring-1 ring-inset ring-emerald-600/20"
        >
          <span class="relative flex size-1.5">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
            <span class="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
          </span>
          2 точки выдачи в Краснодаре
        </div>

        <div class="mb-4 flex flex-wrap gap-2">
          <UButton
            size="xs"
            color="neutral"
            variant="outline"
            leading-icon="i-lucide-map-pin"
            class="rounded-full"
            @click="isMapOpen = true"
          >
            Расположение
          </UButton>
          <UButton
            size="xs"
            color="neutral"
            variant="outline"
            leading-icon="i-lucide-phone"
            class="rounded-full"
            @click="isMapOpen = true"
          >
            Контакты
          </UButton>
        </div>

        <h1 class="max-w-3xl text-4xl font-semibold sm:tracking-tight text-slate-800 sm:text-5xl">
          Прокат <span class="text-primary-500">инструмента</span> в Краснодаре
        </h1>

        <p class="mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">
          Надёжная строительная техника без переплат. Держим честные цены, регулярно обслуживаем оборудование и помогаем
          с подбором под вашу задачу.
        </p>

        <div class="mt-6 flex w-full max-w-3xl flex-wrap gap-1.5 sm:gap-2.5">
          <button
            v-for="highlight in heroHighlights" :key="highlight.label" type="button"
            class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[14px] backdrop-blur-sm transition-colors sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            :class="activeHighlightLabel === highlight.label
              ? 'border-primary/25 bg-primary/10 text-primary-600'
              : 'border-slate-200/80 bg-white/85 text-slate-700 hover:border-primary/20 hover:bg-primary/5 hover:text-primary'"
            @click="selectedHighlight = highlight.label"
          >
            <UIcon :name="highlight.icon" class="size-3 shrink-0 sm:size-4" />
            <span
              class="font-medium"
              :class="activeHighlightLabel === highlight.label ? 'text-primary-600' : 'text-highlighted'"
            >
              <span class="sm:hidden">{{ highlight.mobileLabel || highlight.label }}</span>
              <span class="hidden sm:inline">{{ highlight.label }}</span>
            </span>
          </button>
        </div>

        <p class="mt-3 text-xs leading-5 text-muted sm:text-[13px]">
          {{ selectedHighlightDescription }}
        </p>

        <div class="mt-8 flex flex-wrap items-center gap-4">
          <UButton
            class="rounded-xl px-6 font-semibold max-md:w-full justify-center" icon="i-lucide-search"
            @click="isSearchOpen = true"
          >
            Поиск по товарам
          </UButton>

          <UButton
            to="/shop" variant="outline" color="primary" icon="i-lucide-shopping-bag"
            class="rounded-xl px-6 font-medium max-md:w-full justify-center"
          >
            Купить инструмент
          </UButton>
        </div>
      </div>
    </UContainer>
    <SearchProductsModal v-model:open="isSearchOpen" />
    <YMapsModal v-model:open="isMapOpen" />
  </section>
</template>

<style scoped>
.hero-floating-icon {
  animation: hero-float-vertical var(--duration, 16s) ease-in-out infinite;
  animation-delay: var(--delay, 0s);
  filter: blur(0.4px);
  will-change: transform;
}

@keyframes hero-float-vertical {

  0%,
  100% {
    transform: translate3d(0, -12px, 0);
  }

  50% {
    transform: translate3d(0, 12px, 0);
  }
}
</style>
