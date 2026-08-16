<script setup lang="ts">
import YMapsWidget from '~/common/ui/YMapsWidget.vue'

interface ContactItem {
  title: string
  value: string
  icon: string
  href?: string
}

const legalDetails = [
  {
    label: 'Юридическое лицо',
    value: 'ООО "Duck Прокат"'
  },
  {
    label: 'ИНН',
    value: '2311358420'
  },
  {
    label: 'ОГРН',
    value: '1242300014587'
  },
  {
    label: 'Юридический адрес',
    value: 'Краснодарский край, Динской район, станица Новотитаровская, Широкая улица, 23/1А'
  }
] as const

const quickContacts: ContactItem[] = [
  {
    title: 'Телефон',
    value: '+7 (989) 200-51-53',
    href: 'tel:+79892005153',
    icon: 'i-lucide-phone'
  },
  {
    title: 'Режим работы',
    value: 'Ежедневно с 9:00 до 18:00',
    icon: 'i-lucide-clock-3'
  },
  {
    title: 'Адрес',
    value: 'Станица Новотитаровская, Широкая улица, 23/1А',
    icon: 'i-lucide-map'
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
            Контакты
          </div>

          <div class="space-y-2">
            <h2 class="max-w-3xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
              Свяжитесь с нами
              <span class="text-primary">удобным способом</span>
            </h2>

            <p class="max-w-2xl text-sm leading-6 text-muted sm:text-base">
              Подскажем по наличию, подберем оборудование под задачу и сориентируем по срокам аренды, залогу и выдаче.
            </p>
          </div>
        </div>

        <div class="hidden h-px flex-1 bg-linear-to-r from-primary/20 via-primary/5 to-transparent md:block" />
      </div>

      <div class="space-y-4">
        <div class="rounded-[28px] border border-default bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div class="grid gap-4 md:grid-cols-3">
            <article
              v-for="item in quickContacts"
              :key="item.title"
              class="rounded-3xl border border-default bg-neutral-50 p-4"
            >
              <div class="flex size-11 items-center justify-center rounded-2xl bg-primary/8 text-primary">
                <UIcon
                  :name="item.icon"
                  class="size-5"
                />
              </div>

              <p class="mt-4 text-sm font-medium text-muted">
                {{ item.title }}
              </p>

              <a
                v-if="item.href"
                :href="item.href"
                class="mt-1 block text-base font-semibold leading-6 text-highlighted transition-colors hover:text-primary"
              >
                {{ item.value }}
              </a>

              <p
                v-else
                class="mt-1 text-base font-semibold leading-6 text-highlighted"
              >
                {{ item.value }}
              </p>
            </article>
          </div>

          <div class="mt-4">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="space-y-2">
                <p class="text-xs font-medium uppercase tracking-[0.12em] text-primary">
                  Реквизиты
                </p>
                <h3 class="text-xl font-semibold text-highlighted">
                  Данные юридического лица
                </h3>
              </div>

              <div class="rounded-full bg-white px-3 py-1 text-xs font-medium text-muted ring-1 ring-inset ring-default">
                Для договоров и закрывающих документов
              </div>
            </div>

            <dl class="mt-5 grid gap-4 sm:grid-cols-2">
              <div
                v-for="item in legalDetails"
                :key="item.label"
                class="rounded-2xl bg-white px-4 py-3 ring-1 ring-inset ring-default"
              >
                <dt class="text-sm text-muted">
                  {{ item.label }}
                </dt>
                <dd class="mt-1 text-sm font-semibold leading-6 text-highlighted sm:text-base">
                  {{ item.value }}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div class="mt-6">
          <div class="mb-4 flex items-start justify-between gap-3 px-2 pt-2 sm:px-3">
            <div class="space-y-3">
              <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
                <span class="size-1.5 rounded-full bg-primary" />
                Как нас найти
              </div>

              <div class="space-y-2">
                <h3 class="text-xl font-semibold tracking-tight text-highlighted sm:text-2xl">
                  Расположение
                  <span class="text-primary">на карте</span>
                </h3>
              </div>
            </div>

            <div class="hidden rounded-full bg-neutral-50 px-3 py-1 text-xs text-muted ring-1 ring-inset ring-default sm:block">
              Краснодар
            </div>
          </div>

          <YMapsWidget />
        </div>
      </div>
    </UContainer>
  </section>
</template>
