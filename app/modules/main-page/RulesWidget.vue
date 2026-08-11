<script lang="ts" setup>
const rules = [
  {
    title: 'Оставьте заявку',
    description: 'Свяжитесь с нами по телефону или отправьте заявку на нашем сайте.',
    icon: 'i-lucide-phone-call'
  },
  {
    title: 'Приезжайте за оборудованием',
    description: 'Приезжайте в офис или на склад для заключения договора и получения техники.',
    icon: 'i-lucide-map-pinned'
  },
  {
    title: 'Подготовьте документы',
    description: 'При наличии прописки РФ предъявите паспорт для заключения договора.',
    icon: 'i-lucide-id-card'
  },
  {
    title: 'Учтите условия залога',
    description: 'При отсутствии прописки РФ или документов оборудование выдается под денежный залог.',
    icon: 'i-lucide-wallet'
  },
  {
    title: 'Завершите оформление',
    description: 'Заключите договор, оплатите прокат и заберите оборудование.',
    icon: 'i-lucide-file-signature'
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
            Условия аренды
          </div>

          <div class="space-y-2">
            <h2 class="max-w-2xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
              Как проходит
              <span class="text-primary">оформление аренды</span>
            </h2>

            <p class="max-w-2xl text-sm leading-6 text-muted sm:text-base">
              Пять простых шагов от заявки до получения оборудования.
            </p>
          </div>
        </div>

        <div class="hidden h-px flex-1 bg-linear-to-r from-primary/20 via-primary/5 to-transparent md:block" />
      </div>

      <div class="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
        <article
          v-for="(rule, index) in rules"
          :key="rule.title"
          class="rounded-3xl border border-default bg-white p-5 sm:p-6"
        >
          <div class="flex items-center gap-3">
            <div class="flex size-12 items-center justify-center rounded-2xl bg-primary/8 text-primary">
              <UIcon
                :name="rule.icon"
                class="size-6"
              />
            </div>
          </div>

          <div class="mt-4 flex items-center gap-2">
            <div class="flex size-8 items-center justify-center rounded-full bg-elevated text-sm font-semibold text-highlighted">
              {{ index + 1 }}
            </div>
            <h3 class=" text-base font-semibold text-highlighted sm:text-lg">
              {{ rule.title }}
            </h3>
          </div>

          <p class="mt-2 text-sm leading-6 text-muted">
            {{ rule.description }}
          </p>
        </article>
      </div>
    </UContainer>
  </section>
</template>
