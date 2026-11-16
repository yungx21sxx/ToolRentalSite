<script lang="ts" setup>
const theses = [
  {
    title: 'Цена за штуку',
    text: 'В карточке одна цена покупки, без пересчёта по суткам.'
  },
  {
    title: 'Несколько позиций',
    text: 'В корзину можно собрать разные инструменты и оформить их одним заказом.'
  },
  {
    title: 'Остаток продажи',
    text: 'К покупке доступно то, что лежит на остатке магазина.'
  }
]
</script>

<template>
  <section class="py-6 sm:py-8">
    <UContainer class="space-y-6 sm:space-y-8">
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
            <span class="size-1.5 rounded-full bg-primary" />
            Перед заказом
          </div>

          <div class="space-y-2">
            <h2 class="max-w-2xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
              Что важно
              <span class="text-primary">при покупке</span>
            </h2>
          </div>
        </div>

        <div class="hidden h-px flex-1 bg-linear-to-r from-primary/20 via-primary/5 to-transparent md:block" />
      </div>

      <ul class="grid gap-3 md:grid-cols-3">
        <li
          v-for="thesis in theses"
          :key="thesis.title"
          class="rounded-[28px] border border-slate-300/80 bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,23,42,0.28)] ring-1 ring-inset ring-white/90 sm:p-6"
        >
          <h3 class="text-base font-semibold text-highlighted sm:text-lg">
            {{ thesis.title }}
          </h3>
          <p class="mt-2 text-sm leading-6 text-muted">
            {{ thesis.text }}
          </p>
        </li>
      </ul>
    </UContainer>
  </section>
</template>
