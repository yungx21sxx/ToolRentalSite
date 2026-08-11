<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const MAP_URL = 'https://yandex.ru/map-widget/v1/?ll=38.998390%2C45.232239&mode=search&oid=196335323632&ol=biz&z=17.03'
const EMBED_MIN_WIDTH = 650
const EMBED_HEIGHT = 400

const rootElement = ref<HTMLElement | null>(null)
const containerWidth = ref(0)
const shouldLoad = ref(false)

const scale = computed(() => {
  if (!containerWidth.value || containerWidth.value >= EMBED_MIN_WIDTH) {
    return 1
  }

  return containerWidth.value / EMBED_MIN_WIDTH
})

const isScaledMode = computed(() => {
  return containerWidth.value > 0 && containerWidth.value < EMBED_MIN_WIDTH
})

const scaledHeight = computed(() => {
  return Math.round(EMBED_HEIGHT * scale.value)
})

const iframeSrc = computed(() => {
  return shouldLoad.value ? MAP_URL : undefined
})

let intersectionObserver: IntersectionObserver | null = null
let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (!rootElement.value) {
    return
  }

  resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0]

    if (!entry) {
      return
    }

    containerWidth.value = entry.contentRect.width
  })

  resizeObserver.observe(rootElement.value)
  containerWidth.value = rootElement.value.getBoundingClientRect().width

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
  resizeObserver?.disconnect()
})
</script>

<template>
  <div
    ref="rootElement"
    class="w-full overflow-hidden rounded-[28px] border border-default bg-white shadow-sm"
  >
    <div
      v-if="isScaledMode"
      class="relative w-full overflow-hidden"
      :style="{ height: `${scaledHeight}px` }"
    >
      <iframe
        v-if="iframeSrc"
        :src="iframeSrc"
        :width="EMBED_MIN_WIDTH"
        :height="EMBED_HEIGHT"
        class="absolute left-0 top-0 border-0"
        :style="{
          transform: `scale(${scale})`,
          transformOrigin: 'top left'
        }"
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

    <div
      v-else
      class="aspect-[16/10] w-full"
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
