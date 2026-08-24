<script setup lang="ts">
import YMapsWidget from '~/common/ui/YMapsWidget.vue'

const legalDetails = [
  {
    label: 'Индивидуальный предприниматель',
    value: 'ИП Чернышев Юрий Андреевич'
  },
  {
    label: 'ИНН',
    value: '231143803796'
  },
  {
    label: 'ОГРНИП',
    value: '326237500268638'
  },
  {
    label: 'Р/С',
    value: '40802810430740043541'
  },
  {
    label: 'К/С',
    value: '30101810100000000602'
  },
  {
    label: 'БИК',
    value: '040349602'
  },
  {
    label: 'Банк',
    value: 'Краснодарское отделение №8619 ПАО СберБанк'
  }
] as const

const primaryPhone = { value: '+7 (989) 200-51-53', href: 'tel:+79892005153' } as const

const messengers = [
  { title: 'MAX', image: '/max_logo.png', href: 'https://max.ru/u/f9LHodD0cOKYUrRwfnAEVq7L8Sngcwtjjl9LNnPhkvGGbeptS-lkLEvMlzw' },
  { title: 'Telegram', icon: 'i-simple-icons-telegram', href: 'https://t.me/DuckPROkat' },
  { title: 'WhatsApp', icon: 'i-simple-icons-whatsapp', href: 'https://wa.me/qr/DSC5IEGCXJ6QG1' }
]

const branches = [
  {
    title: 'Филиал 1',
    location: 'Станица Новотитаровская, Широкая улица, 23/1А',
    routeHref: 'https://yandex.ru/maps/-/CTwwySNA',
    details: [
      {
        label: 'Телефон',
        value: '+7 (989) 200-51-53',
        href: 'tel:+79892005153',
        icon: 'i-lucide-phone'
      },
      {
        label: 'Режим работы',
        value: 'Ежедневно с 9:00 до 18:00',
        icon: 'i-lucide-clock-3'
      }
    ]
  },
  {
    title: 'Филиал 2',
    location: 'Посёлок Южный, Северная улица, 16Д',
    routeHref: 'https://yandex.ru/maps/-/CTwwy-pH',
    details: [
      {
        label: 'Телефон',
        value: '+7 (918) 999-86-72',
        href: 'tel:+79189998672',
        icon: 'i-lucide-phone'
      },
      {
        label: 'Режим работы',
        value: 'Ежедневно с 9:00 до 18:00',
        icon: 'i-lucide-clock-3'
      }
    ]
  }
]
</script>

<template>
  <section class="py-6 sm:py-8">
    <UContainer class="space-y-6 sm:space-y-8">
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            <span class="size-1.5 rounded-full bg-primary" />
            Контакты
          </div>

          <div class="space-y-2">
            <h2 class="max-w-3xl text-2xl font-semibold tracking-[-0.03em] text-highlighted sm:text-[1.9rem]">
              Свяжитесь с нами
              <span class="text-primary">удобным способом</span>
            </h2>

            <p class="max-w-2xl text-sm leading-6 text-muted/90 sm:text-[15px]">
              Подскажем по наличию, подберем оборудование под задачу и сориентируем по срокам аренды, залогу и выдаче.
            </p>
          </div>
        </div>

        <div class="hidden h-px flex-1 bg-linear-to-r from-primary/20 via-primary/5 to-transparent md:block" />
      </div>

      <div class="space-y-4">
        <div class="rounded-[28px] border border-default bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <div class="grid gap-5 xl:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)]">
            <article>
              <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                Основной контакт
              </p>

              <div class="mt-3 flex items-center gap-3">
                <div class="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white text-primary ring-1 ring-inset ring-default">
                  <UIcon name="i-lucide-phone" class="size-4.5" />
                </div>

                <a :href="primaryPhone.href" class="block text-xl font-semibold leading-none tracking-[-0.03em] text-highlighted tabular-nums transition-colors hover:text-primary sm:text-2xl">
                  {{ primaryPhone.value }}
                </a>
              </div>

              <p class="mt-4 max-w-sm text-[15px] leading-7 text-muted/90">
                По этому номеру можно уточнить наличие, условия аренды и подобрать ближайший филиал.
              </p>

              <div class="mt-6 border-t border-default/80 pt-5">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                  Мессенджеры
                </p>

                <div class="mt-3 flex flex-wrap gap-2">
                  <a
                    v-for="messenger in messengers"
                    :key="messenger.title"
                    :href="messenger.href"
                    class="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[13px] font-medium text-highlighted ring-1 ring-inset ring-default transition-colors hover:text-primary"
                  >
                    <img v-if="messenger.image" :src="messenger.image" :alt="messenger.title" class="size-4 rounded-sm object-contain">
                    <UIcon v-else-if="messenger.icon" :name="messenger.icon" class="size-4" />

                    <span>{{ messenger.title }}</span>
                  </a>
                </div>
              </div>
            </article>

            <div class="space-y-3">
              <div>
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                  Филиалы
                </p>
                <h3 class="mt-1 text-[1.35rem] font-semibold leading-tight tracking-[-0.025em] text-highlighted sm:text-[1.5rem]">
                  Контакты по адресам
                </h3>
              </div>

              <div class="grid gap-3 md:grid-cols-2">
                <article
                  v-for="branch in branches"
                  :key="branch.location"
                  class="rounded-3xl bg-neutral-50 p-5"
                >
                  <div>
                    <p class="text-[13px] font-medium text-muted/80">
                      Точка выдачи
                    </p>
                    <h4 class="mt-2 text-base font-semibold leading-6 tracking-[-0.02em] text-highlighted sm:text-[18px]">
                      {{ branch.location }}
                    </h4>
                  </div>

                  <a
                    :href="branch.routeHref"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[13px] font-medium text-highlighted ring-1 ring-inset ring-default transition-colors hover:text-primary"
                  >
                    <UIcon name="i-lucide-route" class="size-4 shrink-0 text-primary" />
                    <span>Проложить маршрут</span>
                  </a>

                  <div class="mt-6 space-y-4">
                    <div v-for="detail in branch.details" :key="detail.label" class="space-y-1.5">
                      <div class="flex items-center gap-2 text-muted/80">
                        <UIcon :name="detail.icon" class="size-3.5 shrink-0 text-primary" />
                        <p class="text-[13px] font-medium">
                          {{ detail.label }}
                        </p>
                      </div>

                      <a v-if="detail.href" :href="detail.href" class="block text-base font-medium leading-6 tracking-[-0.01em] text-highlighted tabular-nums transition-colors hover:text-primary">
                        {{ detail.value }}
                      </a>

                      <p v-else class="text-base font-medium leading-6 tracking-[-0.01em] text-highlighted">
                        {{ detail.value }}
                      </p>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          </div>

          <div class="mt-6">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="space-y-2">
                <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                  Реквизиты
                </p>
                <h3 class="text-[1.35rem] font-semibold leading-tight tracking-[-0.025em] text-highlighted sm:text-[1.45rem]">
                  Реквизиты ИП
                </h3>
              </div>

              <div class="rounded-full bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted ring-1 ring-inset ring-default">
                Для договоров и закрывающих документов
              </div>
            </div>

            <dl class="mt-5 grid gap-4 sm:grid-cols-2">
              <div v-for="item in legalDetails" :key="item.label" class="rounded-2xl bg-white px-4 py-3 ring-1 ring-inset ring-default">
                <dt class="text-[13px] font-medium text-muted/80">
                  {{ item.label }}
                </dt>
                <dd class="mt-1 text-[15px] font-semibold leading-6 tracking-[-0.01em] text-highlighted sm:text-base">
                  {{ item.value }}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div class="mt-6">
          <div class="mb-4 flex items-start justify-between gap-3 px-2 pt-2 sm:px-3">
            <div class="space-y-3">
              <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                <span class="size-1.5 rounded-full bg-primary" />
                Как нас найти
              </div>

              <div class="space-y-2">
                <h3 class="text-[1.35rem] font-semibold leading-tight tracking-[-0.025em] text-highlighted sm:text-[1.5rem]">
                  Расположение <span class="text-primary">на карте</span>
                </h3>
              </div>
            </div>

            <div class="hidden rounded-full bg-neutral-50 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted ring-1 ring-inset ring-default sm:block">
              Краснодар
            </div>
          </div>

          <YMapsWidget />
        </div>
      </div>
    </UContainer>
  </section>
</template>
