<script lang="ts" setup>
const advantages = [
  {
    title: 'Доставка',
    description: 'Быстро доставим после согласования с менеджером.',
    icon: 'i-lucide-truck'
  },
  {
    title: 'Клиентский сервис',
    description: 'Отвечаем на вопросы покупателей в течение 10 минут.',
    icon: 'i-lucide-headset'
  },
  {
    title: 'Качественное оборудование',
    description: 'Техника в наличии и готова к работе.',
    icon: 'i-lucide-shield-check'
  },
  {
    title: 'Гибкие условия',
    description: 'Скидки и привилегии постоянным клиентам.',
    icon: 'i-lucide-badge-percent'
  }
] as const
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

      <div class="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article
          v-for="advantage in advantages"
          :key="advantage.title"
          class="rounded-3xl border border-default bg-white p-5 sm:p-6"
        >
          <div class="flex size-12 items-center justify-center rounded-2xl bg-primary/8 text-primary">
            <UIcon
              :name="advantage.icon"
              class="size-6"
            />
          </div>

          <h3 class="mt-4 text-base font-semibold text-highlighted sm:text-lg">
            {{ advantage.title }}
          </h3>

          <p class="mt-2 text-sm leading-6 text-muted">
            {{ advantage.description }}
          </p>
        </article>
      </div>
    </UContainer>
  </section>
</template>
