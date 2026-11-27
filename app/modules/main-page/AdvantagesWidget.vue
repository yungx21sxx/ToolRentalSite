<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import { useSiteStore } from '~/common/stores/site'
import { buildMainPageHighlights } from '~/modules/main-page/highlights'

const siteStore = useSiteStore()

const REVIEWS_WIDGET_URL = 'https://yandex.ru/maps-reviews-widget/196335323632?comments'
const REVIEWS_WIDGET_LINK = 'https://yandex.ru/maps/org/duck_prokat/196335323632/'

const advantageCardStyles = [
  {
    glow: 'bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.18),rgba(251,191,36,0)_62%)]',
    accent: 'bg-amber-100 text-amber-700 ring-amber-200/80'
  },
  {
    glow: 'bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.16),rgba(59,130,246,0)_62%)]',
    accent: 'bg-sky-100 text-sky-700 ring-sky-200/80'
  },
  {
    glow: 'bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),rgba(16,185,129,0)_62%)]',
    accent: 'bg-emerald-100 text-emerald-700 ring-emerald-200/80'
  },
  {
    glow: 'bg-[radial-gradient(circle_at_top_left,rgba(244,114,182,0.16),rgba(244,114,182,0)_62%)]',
    accent: 'bg-rose-100 text-rose-700 ring-rose-200/80'
  }
] as const

const advantages = computed(() => {
  return buildMainPageHighlights(siteStore.deliverySettings).map((highlight, index) => ({
    title: highlight.label,
    description: highlight.description,
    icon: highlight.icon,
    glow: advantageCardStyles[index]?.glow ?? advantageCardStyles[0].glow,
    accent: advantageCardStyles[index]?.accent ?? advantageCardStyles[0].accent
  }))
})

const reviewsRootElement = ref<HTMLElement | null>(null)
const shouldLoadReviews = ref(false)

const reviewsIframeSrc = computed(() => {
  return shouldLoadReviews.value ? REVIEWS_WIDGET_URL : undefined
})

let intersectionObserver: IntersectionObserver | null = null

onMounted(() => {
  if (!reviewsRootElement.value) {
    return
  }

  intersectionObserver = new IntersectionObserver((entries) => {
    const entry = entries[0]

    if (!entry?.isIntersecting) {
      return
    }

    shouldLoadReviews.value = true
    intersectionObserver?.disconnect()
    intersectionObserver = null
  }, {
    rootMargin: '200px 0px'
  })

  intersectionObserver.observe(reviewsRootElement.value)
})

onBeforeUnmount(() => {
  intersectionObserver?.disconnect()
})
</script>

<template>
  <section class="py-6 sm:py-8">
    <UContainer class="space-y-6 sm:space-y-8">
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
            <span class="size-1.5 rounded-full bg-primary" />
            Наши преимущества
          </div>

          <div class="space-y-2">
            <h2 class="max-w-2xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
              Почему аренда у нас
              <span class="text-primary">удобнее и спокойнее</span>
            </h2>

            <p class="max-w-2xl text-sm leading-6 text-muted sm:text-base">
              Делаем аренду строительного и садового инструмента простой, быстрой и понятной на каждом этапе.
            </p>
          </div>
        </div>

        <div class="hidden h-px flex-1 bg-linear-to-r from-primary/20 via-primary/5 to-transparent md:block" />
      </div>

      <div class="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)] xl:items-stretch">
        <div
          ref="reviewsRootElement"
          class="flex h-[550px] flex-col overflow-hidden rounded-[28px] border border-slate-300/80 bg-white shadow-[0_16px_40px_-28px_rgba(15,23,42,0.28)] ring-1 ring-inset ring-white/90 xl:h-auto"
        >
          <div class="relative overflow-hidden border-b border-default/80 px-5 py-5 sm:px-6">
            <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),rgba(59,130,246,0)_55%),radial-gradient(circle_at_bottom_right,rgba(251,191,36,0.12),rgba(251,191,36,0)_50%)]" />

            <div class="relative space-y-2">
              <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                <span class="size-1.5 rounded-full bg-primary" />
                Отзывы
              </div>

              <h3 class="text-[1.35rem] font-semibold leading-tight tracking-[-0.025em] text-highlighted sm:text-[1.5rem]">
                Честные отзывы <span class="text-primary">клиентов</span>
              </h3>
            </div>
          </div>

          <div class="relative min-h-0 flex-1">
            <iframe
              v-if="reviewsIframeSrc"
              :src="reviewsIframeSrc"
              class="block h-full w-full border-0"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              title="Отзывы клиентов Duck Прокат на Яндекс Картах"
            />

            <div
              v-else
              class="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.08),rgba(59,130,246,0)_45%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.96))] px-6 text-center text-sm text-muted"
            >
              Загружаем отзывы...
            </div>

            <a
              :href="REVIEWS_WIDGET_LINK"
              target="_blank"
              rel="noopener noreferrer"
              class="absolute inset-x-0 bottom-2 mx-auto block max-w-full truncate px-4 text-center text-[10px] text-[#b3b3b3]"
            >
              Duck Прокат на карте Краснодарского края — Яндекс Карты
            </a>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
          <article
            v-for="advantage in advantages"
            :key="advantage.title"
            class="group relative overflow-hidden rounded-[28px] border border-slate-300/80 bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,23,42,0.28)] ring-1 ring-inset ring-white/90 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_24px_60px_-28px_rgba(15,23,42,0.3)] sm:p-6"
          >
            <div class="pointer-events-none absolute inset-0 opacity-90">
              <div
                class="absolute inset-0"
                :class="advantage.glow"
              />
              <div class="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,0.95),rgba(255,255,255,0))]" />
              <div class="absolute -right-10 bottom-0 size-28 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.98),rgba(255,255,255,0)_72%)]" />
            </div>

            <div
              class="relative flex size-12 items-center justify-center rounded-2xl ring-1 ring-inset transition-transform duration-300 group-hover:scale-105"
              :class="advantage.accent"
            >
              <div
                class="absolute inset-0 rounded-2xl"
                :class="advantage.accent"
              />
              <UIcon
                :name="advantage.icon"
                class="relative z-10 size-6"
              />
            </div>

            <h3 class="relative mt-4 text-base font-semibold text-highlighted sm:text-lg">
              {{ advantage.title }}
            </h3>

            <p class="relative mt-2 text-sm leading-6 text-muted">
              {{ advantage.description }}
            </p>
          </article>
        </div>
      </div>
    </UContainer>
  </section>
</template>
