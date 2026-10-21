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
  <section class="contacts-section  my-10 sm:my-14 lg:my-16">
    <UContainer>
      <div class="grid gap-8 pb-9 sm:pb-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end lg:gap-16">
        <div>
          <p class="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Контакты Duck Прокат
          </p>
          <h2 class="mt-4 text-3xl font-semibold leading-[1.12] tracking-[-0.045em] text-highlighted lg:text-4xl">
            Нужен инструмент?
            <span class="mt-1 block text-primary">Давайте подберём.</span>
          </h2>
          <p class="mt-5 max-w-lg text-sm leading-7 text-muted sm:text-base">
            Расскажите, что планируете сделать. Подскажем по наличию,
            подберём оборудование и объясним условия аренды.
          </p>
        </div>

        <div class="min-w-0 sm:pl-7 lg:pb-1">
          <p class="text-xs font-medium uppercase tracking-[0.12em] text-muted">
            Позвоните нам
          </p>
          <a
            :href="primaryPhone.href"
            class="mt-2 inline-block whitespace-nowrap text-3xl lg:text-4xl font-semibold leading-tight tracking-[-0.045em] text-highlighted tabular-nums transition-colors hover:text-primary"
          >
            {{ primaryPhone.value }}
          </a>
          <p class="mt-3 flex items-center gap-2 text-sm text-muted">
            <UIcon name="i-lucide-clock-3" class="size-4 shrink-0" aria-hidden="true" />
            Ежедневно, с 9:00 до 18:00
          </p>

          <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1">
            <a
              v-for="messenger in messengers"
              :key="messenger.title"
              :href="messenger.href"
              :aria-label="`Написать в ${messenger.title}`"
              class="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-highlighted transition-colors hover:text-primary"
            >
              <img
                v-if="messenger.image"
                :src="messenger.image"
                alt=""
                class="size-5 rounded-sm object-contain"
              >
              <UIcon v-else-if="messenger.icon" :name="messenger.icon" class="size-5" aria-hidden="true" />
              <span>{{ messenger.title }}</span>
            </a>
          </div>
        </div>
      </div>

      <div class="grid gap-8 border-t border-default pt-8 sm:pt-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
        <div class="min-w-0">
          <h3 class="text-2xl font-semibold tracking-[-0.03em] text-highlighted">
            Где забрать инструмент
          </h3>
          <p class="mt-2 text-sm leading-6 text-muted">
            Выберите ближайший пункт выдачи.
          </p>

          <div class="mt-3 divide-y divide-default">
            <article
              v-for="(branch, index) in branches"
              :key="branch.location"
              class="flex gap-4 py-6 sm:gap-5"
            >
              <span class="mt-0.5 shrink-0 text-sm font-semibold text-primary tabular-nums" aria-hidden="true">
                {{ String(index + 1).padStart(2, '0') }}
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-xs font-medium uppercase tracking-[0.12em] text-muted">
                  {{ branch.title }}
                </p>
                <h4 class="mt-2 text-lg font-semibold leading-7 tracking-[-0.02em] text-highlighted">
                  {{ branch.location }}
                </h4>

                <div class="mt-4 space-y-2">
                  <div v-for="detail in branch.details" :key="detail.label" class="flex items-center gap-2.5">
                    <UIcon :name="detail.icon" class="size-4 shrink-0 text-muted" aria-hidden="true" />
                    <span class="sr-only">{{ detail.label }}:</span>
                    <a
                      v-if="detail.href"
                      :href="detail.href"
                      class="text-base font-medium text-highlighted tabular-nums transition-colors hover:text-primary"
                    >
                      {{ detail.value }}
                    </a>
                    <p v-else class="text-sm leading-6 text-muted">
                      {{ detail.value }}
                    </p>
                  </div>
                </div>

                <a
                  :href="branch.routeHref"
                  target="_blank"
                  rel="noopener noreferrer"
                  :aria-label="`Проложить маршрут: ${branch.location}`"
                  class="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:decoration-primary"
                >
                  Проложить маршрут
                  <UIcon name="i-lucide-arrow-up-right" class="size-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>
        </div>

        <div class="min-w-0">
          <YMapsWidget class="contacts-map" />
          <p class="mt-3 flex items-center gap-2 text-xs leading-5 text-muted">
            <UIcon name="i-lucide-map-pin" class="size-3.5 shrink-0" aria-hidden="true" />
            Новотитаровская и Южный · Краснодарский край
          </p>
        </div>
      </div>

      <div class="mt-8 grid gap-5 border-t border-default pt-7 sm:mt-10 lg:grid-cols-[minmax(0,0.35fr)_minmax(0,1fr)] lg:gap-12">
        <div>
          <h3 class="text-lg font-semibold tracking-[-0.02em] text-highlighted">
            Реквизиты
          </h3>
          <p class="mt-2 max-w-xs text-sm leading-6 text-muted">
            Для договоров и закрывающих документов.
          </p>
        </div>

        <dl class="grid min-w-0 gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
          <div
            v-for="(item, index) in legalDetails"
            :key="item.label"
            class="min-w-0 border-b border-default/70 py-3 first:pt-0"
            :class="index === 0 || item.label === 'Банк' ? 'sm:col-span-2 xl:col-span-3' : ''"
          >
            <dt class="text-xs leading-5 text-muted">
              {{ item.label }}
            </dt>
            <dd class="mt-1 break-words text-sm font-medium leading-6 text-highlighted tabular-nums">
              {{ item.value }}
            </dd>
          </div>
        </dl>
      </div>
    </UContainer>
  </section>
</template>

<style scoped>
.contacts-section :where(a):focus-visible {
  outline: 2px solid var(--ui-primary);
  outline-offset: 4px;
  border-radius: 3px;
}

.contacts-map {
  border-radius: 20px;
  box-shadow: none;
}

.contacts-map :deep(> div) {
  height: 340px;
  aspect-ratio: auto;
}

@media (min-width: 1024px) {
  .contacts-map :deep(> div) {
    height: 480px;
  }
}
</style>
