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
      title: 'Оставьте заявку',
      description: 'Позвоните нам или отправьте заявку на сайте, чтобы мы подтвердили наличие техники.',
      icon: 'i-lucide-phone-call'
    },
    {
      title: 'Подтвердите детали',
      description: 'Согласуйте даты аренды, стоимость и пункт самовывоза с менеджером.',
      icon: 'i-lucide-badge-check'
    },
    {
      title: 'Подготовьте документы',
      description: 'Для оформления договора понадобится паспорт РФ. При необходимости уточним условия заранее.',
      icon: 'i-lucide-id-card'
    },
    {
      title: 'Приезжайте за техникой',
      description: 'Подъезжайте в выбранный пункт проката, подпишите договор и при необходимости внесите залог.',
      icon: 'i-lucide-map-pinned'
    },
    {
      title: 'Заберите оборудование',
      description: 'Оплатите аренду, примите технику и сразу можете начинать работу.',
      icon: 'i-lucide-file-signature'
    }
  ],
  'delivery': [
    {
      title: 'Оставьте заявку',
      description: 'Позвоните нам или отправьте заявку на сайте, чтобы мы подобрали технику и окно доставки.',
      icon: 'i-lucide-phone-call'
    },
    {
      title: 'Согласуйте адрес и время',
      description: 'Менеджер уточнит адрес, дату, время доставки и стоимость аренды.',
      icon: 'i-lucide-truck'
    },
    {
      title: 'Отправьте данные для договора',
      description: 'Подготовьте паспортные данные и контактную информацию для оформления документов.',
      icon: 'i-lucide-id-card'
    },
    {
      title: 'Примите доставку',
      description: 'В назначенное время привезем оборудование, оформим договор и при необходимости примем залог.',
      icon: 'i-lucide-package-check'
    },
    {
      title: 'Подтвердите получение',
      description: 'Оплатите аренду, проверьте комплектность и начинайте пользоваться техникой.',
      icon: 'i-lucide-file-signature'
    }
  ]
} as const

type DeliveryType = 'self-pickup' | 'delivery'

const selectedDeliveryType = ref<DeliveryType>('self-pickup')
const deliveryTypeTabs = computed(() => [...deliveryTypeItems])
const rules = computed(() => rulesByDeliveryType[selectedDeliveryType.value])
const rulesDescription = computed(() => {
  return selectedDeliveryType.value === 'self-pickup'
    ? 'Пять простых шагов от заявки до получения оборудования в пункте проката.'
    : 'Пять понятных шагов от заявки до доставки оборудования по вашему адресу.'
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
            Условия аренды
          </div>

          <div class="space-y-2">
            <h2 class="max-w-2xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
              Как проходит
              <span class="text-primary">оформление аренды</span>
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
