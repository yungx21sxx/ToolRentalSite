<script lang="ts" setup>
import { shopFaqItems } from '~/modules/rent-page/shop-faq'

const items = shopFaqItems.map((item, index) => ({
  label: item.question,
  value: `shop-faq-${index}`,
  answer: item.answer,
  link: item.link
}))
</script>

<template>
  <section class="py-6 sm:py-8">
    <UContainer class="space-y-6 sm:space-y-8">
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
            <span class="size-1.5 rounded-full bg-primary" />
            Вопросы
          </div>

          <div class="space-y-2">
            <h2 class="max-w-2xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
              Вопросы
              <span class="text-primary">о покупке</span>
            </h2>

            <p class="max-w-2xl text-sm leading-6 text-muted sm:text-base">
              Самовывоз, доставка, оплата и что делать, если инструмент нужен ненадолго.
            </p>
          </div>
        </div>

        <div class="hidden h-px flex-1 bg-linear-to-r from-primary/20 via-primary/5 to-transparent md:block" />
      </div>

      <UAccordion
        type="multiple"
        :items="items"
        :ui="{
          item: 'mb-3 overflow-hidden rounded-[28px] border border-slate-300/80 bg-white shadow-[0_16px_40px_-28px_rgba(15,23,42,0.28)] ring-1 ring-inset ring-white/90 last:mb-0',
          header: 'm-0',
          trigger: 'min-h-11 px-5 py-4 text-left text-base font-semibold text-highlighted sm:px-6',
          body: 'px-5 pb-5 text-sm leading-6 text-muted sm:px-6 sm:text-base',
          trailingIcon: 'size-5 shrink-0 text-slate-400'
        }"
      >
        <template #body="{ item }">
          <p>
            {{ item.answer }}
            <NuxtLink
              v-if="item.link"
              :to="item.link.to"
              class="font-medium text-primary underline-offset-4 hover:underline"
            >
              {{ item.link.label }}
            </NuxtLink>
          </p>
        </template>
      </UAccordion>
    </UContainer>
  </section>
</template>
