<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{
  fill?: boolean
}>()

const MAP_URL = 'https://yandex.ru/map-widget/v1/?um=constructor%3A0fe488b5e8690bc241787c1349357ab709f45bbc149717e09b7bcb58d16264c9&amp;source=constructor'

const rootElement = ref<HTMLElement | null>(null)
const shouldLoad = ref(false)

const iframeSrc = computed(() => {
  return shouldLoad.value ? MAP_URL : undefined
})

let intersectionObserver: IntersectionObserver | null = null

onMounted(() => {
  if (props.fill) {
    shouldLoad.value = true
    return
  }

  if (!rootElement.value) {
    return
  }

  intersectionObserver = new IntersectionObserver((entries) => {
    const entry = entries[0]

    if (!entry?.isIntersecting) {
      return
    }

    shouldLoad.value = true
    intersectionObserver?.disconnect()
    intersectionObserver = null
  }, {
    rootMargin: '200px 0px'
  })

  intersectionObserver.observe(rootElement.value)
})

onBeforeUnmount(() => {
  intersectionObserver?.disconnect()
})
</script>

<template>
  <div
    ref="rootElement"
    class="w-full overflow-hidden bg-white"
    :class="fill ? 'h-full' : 'rounded-[28px] border border-default shadow-sm'"
  >
    <div
      class="w-full"
      :class="fill ? 'h-full' : 'h-[520px] md:h-auto md:aspect-[16/8]'"
    >
      <iframe
        v-if="iframeSrc"
        :src="iframeSrc"
        class="block h-full w-full border-0"
        allowfullscreen
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"
        title="Карта с пунктом проката"
      />

      <div
        v-else
        class="flex h-full w-full items-center justify-center bg-neutral-50 text-sm text-muted"
      >
        Загружаем карту...
      </div>
    </div>
  </div>
</template>
