<script setup lang="ts">
import { computed } from 'vue'

import { contactBranches } from '~/common/ui/contact-branches'
import YMapsWidget from '~/common/ui/YMapsWidget.vue'

const open = defineModel<boolean>('open', { default: false })

const { isMobile } = useDevice()

const accordionItems = contactBranches.map((branch, index) => ({
  label: branch.location,
  value: `branch-${index}`,
  branch
}))

const modalUi = computed(() => {
  if (isMobile) {
    return {
      content: 'h-dvh max-h-dvh',
      body: 'relative min-h-0 flex-1 overflow-hidden p-0'
    }
  }

  return {
    content: 'sm:max-w-5xl',
    body: 'p-4 sm:p-5'
  }
})
</script>

<template>
  <UModal
    v-model:open="open"
    title="Где забрать инструмент"
    :fullscreen="isMobile"
    :ui="modalUi"
  >
    <template #body>
      <div
        v-if="open"
        :class="isMobile ? 'absolute inset-0' : 'flex flex-col gap-4'"
      >
        <YMapsWidget
          :fill="isMobile"
          :class="isMobile ? 'absolute inset-0' : undefined"
        />

        <div
          v-if="isMobile"
          class="absolute inset-x-0 bottom-0 z-10 max-h-[46%] overflow-y-auto p-3"
        >
          <UAccordion
            type="multiple"
            :items="accordionItems"
            :ui="{
              item: 'mb-2 overflow-hidden rounded-2xl border border-default bg-white shadow-sm last:mb-0',
              header: 'm-0',
              trigger: 'px-4 py-3 text-left',
              body: 'px-4 pb-4',
              trailingIcon: 'hidden'
            }"
          >
            <template #default="{ item }">
              <div class="flex min-w-0 flex-1 items-center justify-between gap-3 pe-1">
                <p class="min-w-0 truncate text-sm font-semibold leading-5 text-highlighted">
                  {{ item.label }}
                </p>
               
              </div>
              <span class="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
                  Контакты
                  <UIcon
                    name="i-lucide-chevron-down"
                    class="size-3.5"
                    aria-hidden="true"
                  />
                </span>
            </template>
            <template #body="{ item }">
              <p class="text-xs font-medium uppercase tracking-[0.12em] text-muted">
                {{ item.branch.title }}
              </p>

              <div class="mt-3 space-y-2">
                <div
                  v-for="detail in item.branch.details"
                  :key="detail.label"
                  class="flex items-center gap-2.5"
                >
                  <UIcon
                    :name="detail.icon"
                    class="size-4 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                  <span class="sr-only">{{ detail.label }}:</span>
                  <a
                    v-if="detail.href"
                    :href="detail.href"
                    class="text-base font-medium text-highlighted tabular-nums"
                  >
                    {{ detail.value }}
                  </a>
                  <p
                    v-else
                    class="text-sm leading-6 text-muted"
                  >
                    {{ detail.value }}
                  </p>
                </div>
              </div>

              <a
                :href="item.branch.routeHref"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="`Проложить маршрут: ${item.branch.location}`"
                class="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline decoration-primary/30 underline-offset-4"
              >
                Проложить маршрут
                <UIcon
                  name="i-lucide-arrow-up-right"
                  class="size-4 shrink-0"
                  aria-hidden="true"
                />
              </a>
            </template>
          </UAccordion>
        </div>

        <div
          v-else
          class="grid grid-cols-2 gap-4"
        >
          <article
            v-for="(branch, index) in contactBranches"
            :key="branch.location"
            class="flex gap-4 rounded-2xl border border-default bg-white p-4"
          >
            <span
              class="mt-0.5 shrink-0 text-sm font-semibold text-primary tabular-nums"
              aria-hidden="true"
            >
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
                <div
                  v-for="detail in branch.details"
                  :key="detail.label"
                  class="flex items-center gap-2.5"
                >
                  <UIcon
                    :name="detail.icon"
                    class="size-4 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                  <span class="sr-only">{{ detail.label }}:</span>
                  <a
                    v-if="detail.href"
                    :href="detail.href"
                    class="text-base font-medium text-highlighted tabular-nums transition-colors hover:text-primary"
                  >
                    {{ detail.value }}
                  </a>
                  <p
                    v-else
                    class="text-sm leading-6 text-muted"
                  >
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
                <UIcon
                  name="i-lucide-arrow-up-right"
                  class="size-4 shrink-0"
                  aria-hidden="true"
                />
              </a>
            </div>
          </article>
        </div>
      </div>
    </template>
  </UModal>
</template>
