<script lang="ts" setup>
import { DEFAULT_OG_IMAGE, SITE_URL } from '#shared/config/seo'

interface RentalTermsStep {
  title: string
  description: string
  items?: string[]
}

const steps: RentalTermsStep[] = [
  {
    title: 'Выбор оборудования',
    description: 'Сначала выберите нужное оборудование на нашем сайте. Мы предлагаем широкий ассортимент: бензиновый и электрический инструмент, садовую технику и многое другое оборудование. Используйте фильтры для быстрого поиска по типу, марке и назначению.'
  },
  {
    title: 'Запрос информации',
    description: 'Если у вас возникли вопросы по аренде или требуется консультация, не стесняйтесь обращаться к нашим специалистам. Вы можете позвонить по указанному на сайте номеру телефона или заполнить форму обратной связи. Мы ответим на все вопросы и поможем выбрать оборудование, соответствующее вашим требованиям.'
  },
  {
    title: 'Оформление аренды',
    description: 'Когда вы определились с выбором, перейдите к оформлению аренды. Мы предлагаем несколько удобных способов.',
    items: [
      'Онлайн-бронирование: укажите желаемую дату и время аренды, а также место получения оборудования.',
      'Телефонный заказ: позвоните нашим менеджерам, и мы оформим аренду для вас.'
    ]
  },
  {
    title: 'Доставка оборудования',
    description: 'Мы предоставляем услуги доставки оборудования по городу. Наша логистика организована таким образом, чтобы доставка происходила быстро и своевременно. Доставка доступна как в заранее оговоренное время, так и в течение дня. Уточните информацию о доставке при оформлении аренды.'
  },
  {
    title: 'Оплата аренды',
    description: 'Оплата за аренду может быть произведена несколькими способами.',
    items: [
      'Наличными: оплатите на месте при получении оборудования.',
      'Безналичным расчетом: оплата возможна по счету с НДС.',
      'При необходимости мы предоставляем все необходимые документы для бухгалтерии и отчетности.'
    ]
  },
  {
    title: 'Возврат оборудования',
    description: 'По окончании срока аренды вам необходимо вернуть оборудование. Мы готовы предоставить возможность возврата в нашем офисе или организовать обратную доставку. Обязательно проверьте оборудование перед возвратом.'
  },
  {
    title: 'Поддержка и сервис',
    description: 'На все время аренды вы можете рассчитывать на консультации и техническую поддержку наших специалистов. Если у вас возникнут какие-либо проблемы, мы готовы оказать помощь.'
  }
]

const advantages = [
  'Широкий ассортимент: выбор оборудования для любых нужд.',
  'Гибкие условия аренды: возможность краткосрочной и долгосрочной аренды.',
  'Доступные цены: конкурентоспособные тарифы на аренду.',
  'Качество и надежность: мы заботимся об исправности и обслуживании всего нашего оборудования.'
] as const

const pageTitle = 'Условия аренды и правила проката инструмента'
const pageDescription = 'Как арендовать строительный инструмент и оборудование в DuckПрокат: онлайн-бронирование, способы оплаты, доставка, возврат и поддержка на всех этапах аренды.'
const canonicalUrl = `${SITE_URL}/rental-terms`

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogImage: DEFAULT_OG_IMAGE,
  ogUrl: canonicalUrl,
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
  twitterImage: DEFAULT_OG_IMAGE,
  twitterCard: 'summary_large_image'
})

useHead({
  link: [
    {
      rel: 'canonical',
      href: canonicalUrl
    }
  ]
})

useSchemaOrg([
  defineWebPage({
    '@id': `${canonicalUrl}#webpage`,
    'url': canonicalUrl,
    'name': pageTitle,
    'description': pageDescription,
    'isPartOf': {
      '@id': `${SITE_URL}#website`
    }
  }),
  defineBreadcrumb({
    '@id': `${canonicalUrl}#breadcrumb`,
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Главная',
        'item': SITE_URL
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': 'Условия аренды',
        'item': canonicalUrl
      }
    ]
  })
])
</script>

<template>
  <section class="bg-neutral-50 py-8 sm:py-10">
    <UContainer class="space-y-8">
      <div class="space-y-4">
        <nav class="flex flex-wrap items-center gap-2 text-sm text-muted">
          <NuxtLink
            to="/"
            class="transition-colors hover:text-highlighted"
          >
            Главная
          </NuxtLink>
          <span>—</span>
          <span class="text-highlighted">Как арендовать оборудование в DuckПрокат</span>
        </nav>

        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
            <span class="size-1.5 rounded-full bg-primary" />
            Условия аренды
          </div>

          <h1 class="max-w-4xl text-3xl font-semibold tracking-tight text-highlighted sm:text-4xl">
            Как арендовать оборудование
            <span class="text-primary">в DuckПрокат</span>
          </h1>

          <p class="max-w-3xl text-sm leading-6 text-muted sm:text-base">
            Аренда оборудования с компанией DuckПрокат - это простой и удобный процесс, который поможет вам получить нужную технику в кратчайшие сроки. Мы предлагаем разнообразное оборудование для строительных, ремонтных и садовых работ.
          </p>
        </div>
      </div>

      <div class="grid gap-4">
        <article
          v-for="(step, index) in steps"
          :key="step.title"
          class="rounded-2xl border border-default bg-default p-5 sm:p-6"
        >
          <div class="flex items-start gap-4">
            <div class="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/8 text-sm font-semibold text-primary">
              {{ index + 1 }}
            </div>

            <div class="min-w-0 space-y-3">
              <h2 class="text-xl font-semibold text-highlighted">
                {{ step.title }}
              </h2>

              <p class="text-sm leading-6 text-muted sm:text-base">
                {{ step.description }}
              </p>

              <ul
                v-if="step.items?.length"
                class="space-y-2"
              >
                <li
                  v-for="item in step.items"
                  :key="item"
                  class="flex items-start gap-3 text-sm leading-6 text-muted sm:text-base"
                >
                  <span class="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{{ item }}</span>
                </li>
              </ul>
            </div>
          </div>
        </article>
      </div>

      <div class="rounded-2xl border border-default bg-default p-5 sm:p-6">
        <div class="space-y-3">
          <h2 class="text-2xl font-semibold text-highlighted">
            Преимущества аренды с нами
          </h2>

          <ul class="grid gap-3 md:grid-cols-2">
            <li
              v-for="item in advantages"
              :key="item"
              class="flex items-start gap-3 rounded-2xl bg-elevated/40 px-4 py-3 text-sm leading-6 text-muted sm:text-base"
            >
              <span class="mt-2 size-2 shrink-0 rounded-full bg-primary" />
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="rounded-2xl bg-primary/6 p-6 sm:p-8">
        <p class="max-w-3xl text-sm leading-6 text-highlighted sm:text-base">
          Получите качественное оборудование в аренду с помощью компании Время Проката, и вы сможете легко и эффективно решать любые задачи. Обратитесь к нам уже сегодня и узнайте, как просто арендовать нужное оборудование.
        </p>
      </div>
    </UContainer>
  </section>
</template>
