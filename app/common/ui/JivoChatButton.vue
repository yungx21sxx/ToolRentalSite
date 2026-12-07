<script setup lang="ts">
useHead({
  script: [
    {
      src: 'https://code.jivo.ru/widget/817M7aabv5',
      async: true
    }
  ]
})

function openChat() {
  const api = (window as Window & { jivo_api?: { open: () => void } }).jivo_api
  if (api?.open) {
    api.open()
  }
}
</script>

<template>
  <button
    type="button"
    class="fixed right-6 bottom-6 z-50 flex size-14 items-center justify-center rounded-full bg-primary-500 text-white shadow-lg transition hover:bg-primary/90 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    aria-label="Открыть чат"
    @click="openChat"
  >
    <UIcon name="i-lucide-message-circle" class="size-6" />
    <span class="absolute top-0.5 right-0.5 size-3.5 rounded-full bg-primary-500 ring-2 ring-white" aria-hidden="true" />
  </button>
</template>

<style>
/* Скрываем стандартную кнопку Jivo, окно чата оставляем */
jdiv.__jivoDesktopButton,
jdiv.__jivoMobileButton,
#jvLabelWrap {
  display: none !important;
}
</style>
