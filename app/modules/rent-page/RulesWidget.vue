<script lang="ts" setup>
const deliveryTypeItems = [
  {
    label: 'Самовывоз',
    value: 'self-pickup'
  },
  {
    label: 'Доставка',
    value: 'delivery'
  }
] as const

const rulesByDeliveryType = {
  'self-pickup': [
    {
      title: 'Выберите в каталоге',
      description: 'Откройте каталог и выберите инструмент с ценой и остатком.',
      icon: 'i-lucide-layout-grid'
    },
    {
      title: 'Оформите заказ',
      description: 'Добавьте товар в корзину и отправьте заказ на сайте.',
      icon: 'i-lucide-shopping-cart'
    },
    {
      title: 'Согласуйте выдачу',
      description: 'Подтвердим наличие и время самовывоза.',
      icon: 'i-lucide-badge-check'
    },
    {
      title: 'Оплатите заказ',
      description: 'Оплату согласуем, когда подтверждаем выдачу.',
      icon: 'i-lucide-wallet'
    },
    {
      title: 'Заберите инструмент',
      description: 'Станица Новотитаровская, Широкая 23/1А или посёлок Южный, Северная 16Д. Ежедневно с 9:00 до 18:00.',
      icon: 'i-lucide-map-pinned'
    }
  ],
  'delivery': [
    {
      title: 'Выберите в каталоге',
      description: 'Откройте каталог и выберите инструмент с ценой и остатком.',
      icon: 'i-lucide-layout-grid'
    },
    {
      title: 'Оформите заказ',
      description: 'Добавьте товар в корзину и отправьте заказ на сайте.',
      icon: 'i-lucide-shopping-cart'
    },
    {
      title: 'Согласуйте доставку',
      description: 'Уточним адрес и время. В радиусе 5 км доставка бесплатная.',
      icon: 'i-lucide-truck'
    },
    {
      title: 'Оплатите заказ',
      description: 'Оплату согласуем, когда подтверждаем доставку.',
      icon: 'i-lucide-wallet'
    },
    {
      title: 'Заберите инструмент',
      description: 'Привезём заказ по согласованному адресу.',
      icon: 'i-lucide-package-check'
    }
  ]
} as const

type DeliveryType = 'self-pickup' | 'delivery'

const selectedDeliveryType = ref<DeliveryType>('self-pickup')
const deliveryTypeTabs = computed(() => [...deliveryTypeItems])
const rules = computed(() => rulesByDeliveryType[selectedDeliveryType.value])
const rulesDescription = computed(() => {
  return selectedDeliveryType.value === 'self-pickup'
    ? 'Пять шагов от выбора в каталоге до получения инструмента на точке.'
    : 'Пять шагов от выбора в каталоге до доставки инструмента.'
})

const { isMobile } = useDevice()
</script>

<template>
  <section class="py-6 sm:py-8">
    <UContainer class="space-y-6 sm:space-y-8">
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
            <span class="size-1.5 rounded-full bg-primary" />
            Как купить
          </div>

          <div class="space-y-2">
            <h2 class="max-w-2xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
              Как проходит
              <span class="text-primary">покупка</span>
            </h2>

            <p class="max-w-2xl text-sm leading-6 text-muted sm:text-base">
              {{ rulesDescription }}
            </p>
          </div>
        </div>

        <div class="hidden h-px flex-1 bg-linear-to-r from-primary/20 via-primary/5 to-transparent md:block" />
      </div>

      <UTabs
        v-model="selectedDeliveryType"
        :items="deliveryTypeTabs"
        value-key="value"
        color="primary"
        variant="pill"
        :content="false"
        class="w-full"
        :ui="{
          list: 'mr-auto grid w-full max-w-md grid-cols-2',
          trigger: 'justify-center rounded-2xl'
        }"
      />

      <UTimeline
        color="primary"
        :default-value="rules.length - 1"
        :orientation="isMobile ? 'vertical' : 'horizontal'"
        :items="[...rules]"
      >
        <template #title="{ item }">
          <h3 class="mb-1 text-[18px] font-semibold text-highlighted">
            {{ item.title }}
          </h3>
        </template>

        <template #description="{ item }">
          <p class="text-sm leading-6 text-muted">
            {{ item.description }}
          </p>
        </template>
      </UTimeline>
    </UContainer>
  </section>
</template>
