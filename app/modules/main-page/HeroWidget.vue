<script lang="ts" setup>
import { storeToRefs } from 'pinia'

import { useCategoriesStore } from '../../common/stores/categories'

const categoriesStore = useCategoriesStore()
const { items: categories, isLoading } = storeToRefs(categoriesStore)

const heroBackgroundIcons = [
  {
    slug: 'elektroinstrumenty_',
    alt: 'Электроинструменты',
    class: 'left-[-1rem] top-[2.5rem] size-12 -rotate-12 opacity-[0.15] sm:left-[4%] sm:size-14 lg:size-16',
    style: '--duration: 7s; --delay: -2s;'
  },
  {
    slug: 'sadovaya_tekhnika',
    alt: 'Садовая техника',
    class: 'right-[6%] top-[2rem] size-10 rotate-12 opacity-[0.15] sm:size-12 lg:size-14',
    style: '--duration: 9s; --delay: -6s;'
  },
  {
    slug: 'izmeritelnye_instrumenty',
    alt: 'Измерительные инструменты',
    class: 'left-[10%] top-[8rem] size-9 rotate-6 opacity-[0.13] sm:left-[18%] sm:size-11 lg:size-12',
    style: '--duration: 7.5s; --delay: -4s;'
  },
  {
    slug: 'teplovye_pushki',
    alt: 'Тепловые пушки',
    class: 'right-[14%] top-[7rem] size-11 -rotate-6 opacity-[0.13] sm:size-12 lg:size-14',
    style: '--duration: 8.5s; --delay: -8s;'
  },
  {
    slug: 'shlifovalnoe_oborudovanie',
    alt: 'Шлифовальное оборудование',
    class: 'left-[4%] top-[13rem] size-10 rotate-[14deg] opacity-[0.13] sm:left-[8%] sm:size-12 lg:size-14',
    style: '--duration: 8s; --delay: -1s;'
  },
  {
    slug: 'kompressory_i_nasosy',
    alt: 'Компрессоры и насосы',
    class: 'right-[20%] top-[12rem] size-10 -rotate-[10deg] opacity-[0.10] sm:size-11 lg:size-12',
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

await categoriesStore.load()
</script>

<template>
  <section class="relative overflow-hidden bg-white">
    <div class="pointer-events-none absolute inset-0">
      <div
        class="absolute left-[-8rem] top-[-6rem] h-72 w-72 rounded-full opacity-80 blur-3xl sm:h-96 sm:w-96"
        style="background: radial-gradient(circle at center, color-mix(in srgb, var(--color-primary) 42%, white) 0%, transparent 68%);"
      />
      <div
        class="absolute right-[-10rem] top-[-4rem] h-80 w-80 rounded-full opacity-75 blur-3xl sm:h-[28rem] sm:w-[28rem]"
        style="background: radial-gradient(circle at center, color-mix(in srgb, var(--color-error) 32%, white) 0%, transparent 70%);"
      />
      <div
        class="absolute bottom-[-10rem] left-[18%] h-72 w-72 rounded-full opacity-70 blur-3xl sm:h-[24rem] sm:w-[24rem]"
        style="background: radial-gradient(circle at center, rgba(251, 191, 36, 0.32) 0%, transparent 68%);"
      />
      <div
        class="absolute inset-x-0 top-0 h-full opacity-35"
        style="background:
          radial-gradient(circle at 18% 24%, rgba(255,255,255,0.82) 0%, transparent 28%),
          radial-gradient(circle at 78% 16%, rgba(255,255,255,0.76) 0%, transparent 26%),
          linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.52) 48%, rgba(255,255,255,0.72) 100%);"
      />
      <div
        class="absolute inset-y-0 left-0 w-28 sm:w-40 lg:w-56"
        style="background: radial-gradient(circle at left center, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.94) 32%, rgba(255,255,255,0.66) 56%, transparent 84%);"
      />
      <div
        class="absolute inset-y-0 right-0 w-28 sm:w-40 lg:w-56"
        style="background: radial-gradient(circle at right center, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.94) 32%, rgba(255,255,255,0.66) 56%, transparent 84%);"
      />

      <img
        v-for="icon in heroBackgroundIcons"
        :key="icon.slug"
        :src="`/categories-icons/${icon.slug}.svg`"
        :alt="icon.alt"
        class="hero-floating-icon absolute object-contain"
        :class="icon.class"
        :style="icon.style"
        aria-hidden="true"
      >
    </div>

    <UContainer class="relative py-18 sm:py-20 lg:py-24">
      <div class="mx-auto flex max-w-4xl flex-col items-center text-center">
        <UBadge
          color="error"
          variant="subtle"
          size="lg"
          class="rounded-full"
        >
          Более 1000 позиций в наличии
        </UBadge>

        <h1 class="mt-6 text-4xl font-semibold tracking-tight text-highlighted sm:text-5xl lg:text-6xl">
          Прокат <span class="text-primary">инструментов</span>  в Краснодаре
        </h1>

        <p class="mt-4 max-w-2xl text-base text-muted sm:text-lg">
          Нужный инструмент без переплат: быстрое оформление, честные условия и выдача в удобной точке проката.
        </p>

        <div class="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <UButton
            to="/categories"
            color="primary"
            size="lg"
            icon="i-lucide-layout-grid"
            class="rounded-full px-6"
          >
            Перейти в каталог
          </UButton>

          <UButton
            to="/contacts"
            color="neutral"
            variant="outline"
            size="lg"
            icon="i-lucide-phone"
            class="rounded-full px-6"
          >
            Связаться с нами
          </UButton>
        </div>
      </div>
    </UContainer>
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
  0%, 100% {
    transform: translate3d(0, -12px, 0);
  }

  50% {
    transform: translate3d(0, 12px, 0);
  }
}
</style>
