<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const title = computed(() => {
  if (props.error.statusCode === 404) return 'Страница не найдена'
  return props.error.statusMessage || 'Ошибка'
})

const errorLog = computed(() => {
  const parts = [
    `statusCode: ${props.error.statusCode}`,
    `statusMessage: ${props.error.statusMessage || '—'}`,
    `message: ${props.error.message || '—'}`,
    `fatal: ${String(props.error.fatal ?? false)}`
  ]

  if (props.error.data !== undefined) {
    try {
      parts.push(`data:\n${JSON.stringify(props.error.data, null, 2)}`)
    } catch {
      parts.push(`data: ${String(props.error.data)}`)
    }
  }

  if (props.error.stack) {
    parts.push(`stack:\n${props.error.stack}`)
  }

  return parts.join('\n\n')
})

function goHome() {
  clearError({ redirect: '/' })
}

function goCatalog() {
  clearError({ redirect: '/catalog' })
}

function goContacts() {
  clearError({ redirect: '/contacts' })
}
</script>

<template>
  <NuxtLayout name="default">
    <div class="error-page relative isolate overflow-hidden">
      <div class="error-page__glow" aria-hidden="true" />
      <div class="error-page__grid" aria-hidden="true" />

      <div class="relative mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-4 py-10 text-center">
        <p class="text-4xl font-semibold tabular-nums text-primary/40">
          {{ error.statusCode }}
        </p>
        <h1 class="mt-2 text-lg font-medium text-highlighted">
          {{ title }}
        </h1>

        <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
          <UButton color="primary" size="sm" icon="i-lucide-home" @click="goHome">
            На главную
          </UButton>
          <UButton color="neutral" variant="soft" size="sm" icon="i-lucide-layout-grid" @click="goCatalog">
            Каталог
          </UButton>
          <UButton color="neutral" variant="ghost" size="sm" icon="i-lucide-phone" @click="goContacts">
            Контакты
          </UButton>
        </div>

        <div class="mt-8 w-full text-left">
          <p class="mb-1.5 text-xs text-muted">Лог ошибки</p>
          <pre class="error-log overflow-x-auto rounded-lg p-3 text-left text-[11px] leading-snug">{{ errorLog }}</pre>
        </div>
      </div>
    </div>
  </NuxtLayout>
</template>

<style scoped>
.error-page {
  background:
    radial-gradient(ellipse 80% 50% at 50% -20%, color-mix(in srgb, var(--ui-primary) 18%, transparent), transparent),
    linear-gradient(180deg, var(--ui-bg) 0%, color-mix(in srgb, var(--ui-primary) 4%, var(--ui-bg)) 100%);
}

.error-page__glow {
  pointer-events: none;
  position: absolute;
  inset: auto 10% 10% 10%;
  height: 40%;
  background: radial-gradient(ellipse at center, color-mix(in srgb, var(--ui-primary) 12%, transparent), transparent 70%);
  filter: blur(40px);
}

.error-page__grid {
  pointer-events: none;
  position: absolute;
  inset: 0;
  opacity: 0.35;
  background-image:
    linear-gradient(color-mix(in srgb, var(--ui-border) 60%, transparent) 1px, transparent 1px),
    linear-gradient(90deg, color-mix(in srgb, var(--ui-border) 60%, transparent) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(ellipse 70% 60% at 50% 40%, #000 20%, transparent 75%);
}

.error-log {
  background: color-mix(in srgb, var(--ui-bg-elevated) 92%, var(--ui-primary));
  border: 1px solid color-mix(in srgb, var(--ui-border) 80%, var(--ui-primary));
  color: var(--ui-text-muted);
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
