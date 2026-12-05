<script lang="ts" setup>
const sections = [
  {
    title: '1. Как оформляется заказ',
    content: [
      '1.1. Покупатель выбирает инструмент с ценой и остатком и отправляет заявку на сайте: имя, телефон, самовывоз или доставка.',
      '1.2. Заявка не является оплаченной покупкой. Продавец подтверждает наличие и способ получения.',
      '1.3. Если инструмент нужен на один день, его оформляют в прокат. Это отдельный заказ, не покупка.'
    ]
  },
  {
    title: '2. Цена и оплата',
    content: [
      '2.1. Цена в карточке указана за одну штуку.',
      '2.2. Сумма заказа складывается из стоимости товаров и доставки. Залога нет.',
      '2.3. Оплату согласуют при подтверждении самовывоза или доставки.'
    ]
  },
  {
    title: '3. Самовывоз и доставка',
    content: [
      '3.1. Самовывоз: станица Новотитаровская, Широкая 23/1А и посёлок Южный, Северная 16Д. Ежедневно с 9:00 до 18:00.',
      '3.2. Доставка бесплатна в радиусе 5 км от пункта выдачи.',
      '3.3. Если адрес дальше, стоимость и время доставки называют при оформлении заказа.'
    ]
  },
  {
    title: '4. Получение',
    content: [
      '4.1. При выдаче покупатель проверяет комплект и работоспособность инструмента.',
      '4.2. После приёмки претензии по видимым повреждениям и комплектности не принимаются.'
    ]
  },
  {
    title: '5. Гарантия и отмена',
    content: [
      '5.1. Гарантия зависит от конкретной позиции. Её условия называют до покупки.',
      '5.2. Заказ можно отменить до выдачи или до передачи в доставку, связавшись с продавцом по телефону +7 (989) 200-51-53.'
    ]
  }
]

useSeoMeta({
  title: 'Условия покупки инструмента',
  description: 'Условия покупки инструмента в DuckПрокат: заказ, оплата без залога, самовывоз, доставка и получение.',
  ogTitle: 'Условия покупки инструмента',
  ogDescription: 'Условия покупки инструмента в DuckПрокат: заказ, оплата без залога, самовывоз, доставка и получение.'
})
</script>

<template>
  <section class="bg-neutral-50 py-8 sm:py-10">
    <UContainer class="space-y-8">
      <div class="space-y-4">
        <nav class="flex flex-wrap items-center gap-2 text-sm text-muted">
          <NuxtLink
            to="/shop"
            class="transition-colors hover:text-highlighted"
          >
            Магазин
          </NuxtLink>
          <span>—</span>
          <span class="text-highlighted">Условия покупки</span>
        </nav>

        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
            <span class="size-1.5 rounded-full bg-primary" />
            Документы
          </div>

          <h1 class="max-w-4xl text-3xl font-semibold tracking-tight text-highlighted sm:text-4xl">
            Условия
            <span class="text-primary">покупки</span>
          </h1>

          <p class="max-w-3xl text-sm leading-6 text-muted sm:text-base">
            Как оформить заказ, оплатить его без залога, забрать самовывозом или получить доставкой.
          </p>
        </div>
      </div>

      <div class="grid gap-4">
        <article
          v-for="section in sections"
          :key="section.title"
          class="rounded-2xl border border-default bg-default p-5 sm:p-6"
        >
          <div class="space-y-4">
            <h2 class="text-xl font-semibold text-highlighted">
              {{ section.title }}
            </h2>

            <div class="space-y-3">
              <p
                v-for="(paragraph, idx) in section.content"
                :key="idx"
                class="text-sm leading-6 text-muted sm:text-base"
              >
                {{ paragraph }}
              </p>
            </div>
          </div>
        </article>
      </div>
    </UContainer>
  </section>
</template>
