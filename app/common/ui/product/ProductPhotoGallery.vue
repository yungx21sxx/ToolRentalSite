<script lang="ts" setup>
import type { ProductPhotoResponse } from '#shared/types/client/response/product.response'

import { computed, nextTick, ref, watch } from 'vue'

const props = defineProps<{
  productName: string
  coverPhoto: string | null
  photos: ProductPhotoResponse[]
}>()

interface GalleryPhoto {
  id: string
  urlMin: string
  urlFull: string
}

const currentIndex = ref(0)
const isFullscreenOpen = ref(false)
const failedPhotoKeys = ref(new Set<string>())
const carousel = ref<{
  emblaApi?: {
    scrollTo: (index: number, jump?: boolean) => void
  }
} | null>(null)
const fullscreenCarousel = ref<{
  emblaApi?: {
    scrollTo: (index: number, jump?: boolean) => void
  }
} | null>(null)

const galleryPhotos = computed<GalleryPhoto[]>(() => {
  if (props.photos.length > 0) {
    return props.photos.map(photo => ({
      id: photo.id,
      urlMin: photo.urlMin,
      urlFull: photo.urlFull
    }))
  }

  const fallbackPhoto = props.coverPhoto || '/product-mock.png'

  return [
    {
      id: 'fallback-photo',
      urlMin: fallbackPhoto,
      urlFull: fallbackPhoto
    }
  ]
})

const hasMultiplePhotos = computed(() => galleryPhotos.value.length > 1)

watch(
  galleryPhotos,
  (photos) => {
    failedPhotoKeys.value = new Set()

    if (!photos.length) {
      currentIndex.value = 0
      return
    }

    if (currentIndex.value > photos.length - 1) {
      currentIndex.value = 0
    }
  },
  {
    immediate: true
  }
)

watch(isFullscreenOpen, (isOpen) => {
  if (!isOpen) {
    carousel.value?.emblaApi?.scrollTo(currentIndex.value, true)
  }
})

function scrollToPhoto(index: number) {
  carousel.value?.emblaApi?.scrollTo(index)

  if (isFullscreenOpen.value) {
    fullscreenCarousel.value?.emblaApi?.scrollTo(index, true)
  }
}

function selectPhoto(index: number) {
  currentIndex.value = index
  scrollToPhoto(index)
}

function photoKey(id: string, variant: 'min' | 'full') {
  return `${id}:${variant}`
}

function isPhotoFailed(id: string, variant: 'min' | 'full') {
  return failedPhotoKeys.value.has(photoKey(id, variant))
}

function markPhotoFailed(id: string, variant: 'min' | 'full') {
  const key = photoKey(id, variant)

  if (failedPhotoKeys.value.has(key)) {
    return
  }

  const next = new Set(failedPhotoKeys.value)
  next.add(key)
  failedPhotoKeys.value = next
}

function handleMainCarouselSelect(index: number) {
  currentIndex.value = index

  if (isFullscreenOpen.value) {
    fullscreenCarousel.value?.emblaApi?.scrollTo(index, true)
  }
}

function handleFullscreenCarouselSelect(index: number) {
  currentIndex.value = index
}

async function openFullscreen(index = currentIndex.value) {
  isFullscreenOpen.value = true
  currentIndex.value = index
  await nextTick()
  fullscreenCarousel.value?.emblaApi?.scrollTo(index, true)
}
</script>

<template>
  <div class="space-y-3">
    <UCarousel
      ref="carousel"
      :items="galleryPhotos"
      arrows
      :prev="{ color: 'neutral', variant: 'ghost', class: 'z-10 size-9 shrink-0 justify-center rounded-full bg-white p-0 text-secondary-900 shadow-lg ring-1 ring-black/10 hover:bg-white active:bg-white disabled:opacity-40' }"
      :next="{ color: 'neutral', variant: 'ghost', class: 'z-10 size-9 shrink-0 justify-center rounded-full bg-white p-0 text-secondary-900 shadow-lg ring-1 ring-black/10 hover:bg-white active:bg-white disabled:opacity-40' }"
      :ui="{
        root: 'rounded-2xl border border-default bg-default',
        viewport: 'overflow-hidden rounded-2xl',
        container: '',
        item: 'basis-full ps-0 md:h-[400px]',
        prev: 'start-3 sm:start-3 top-1/2 -translate-y-1/2',
        next: 'end-3 sm:end-3 top-1/2 -translate-y-1/2'
      }"
      class="w-full"
      @select="handleMainCarouselSelect"
    >
      <template #default="{ item, index }">
        <button
          type="button"
          class="block h-full w-full cursor-zoom-in"
          @click="openFullscreen(index)"
        >
          <img
            v-if="!isPhotoFailed(item.id, 'full')"
            :src="item.urlFull"
            alt=""
            class="block w-full object-contain md:aspect-auto h-[300px]"
            loading="lazy"
            @error="markPhotoFailed(item.id, 'full')"
          >
          <div
            v-else
            class="relative flex h-[300px] w-full flex-col items-center justify-center gap-2 overflow-hidden bg-[#f7f4f2] md:h-full md:min-h-[400px]"
          >
            <div class="absolute size-28 rounded-full bg-primary/15 blur-2xl" />
            <div class="relative flex size-14 items-center justify-center rounded-2xl border border-primary/15 bg-white/90 shadow-sm">
              <UIcon name="i-lucide-image" class="size-7 text-primary" />
            </div>
            <span class="relative text-xs font-medium text-muted">нет фото</span>
          </div>
        </button>
      </template>
    </UCarousel>

    <div
      v-if="hasMultiplePhotos"
      class="grid grid-cols-4 gap-3 sm:grid-cols-7"
    >
      <button
        v-for="(photo, index) in galleryPhotos"
        :key="photo.id"
        type="button"
        class="overflow-hidden rounded-2xl border bg-default transition"
        :class="index === currentIndex ? 'border-primary ring-2 ring-primary/20' : 'border-default hover:border-primary/40'"
        @click="selectPhoto(index)"
      >
        <img
          v-if="!isPhotoFailed(photo.id, 'min')"
          :src="photo.urlMin"
          alt=""
          class="aspect-square w-full object-cover"
          loading="lazy"
          @error="markPhotoFailed(photo.id, 'min')"
        >
        <div
          v-else
          class="relative flex aspect-square w-full flex-col items-center justify-center gap-1 overflow-hidden bg-[#f7f4f2]"
        >
          <div class="absolute size-12 rounded-full bg-primary/15 blur-xl" />
          <div class="relative flex size-8 items-center justify-center rounded-xl border border-primary/15 bg-white/90 shadow-sm">
            <UIcon name="i-lucide-image" class="size-4 text-primary" />
          </div>
        </div>
      </button>
    </div>
  </div>

  <UModal
    v-model:open="isFullscreenOpen"
    fullscreen
    :title="productName"
    :ui="{
      overlay: ' backdrop-blur-sm',
      content: 'fixed inset-0 h-[100dvh] w-[100dvw] max-w-none rounded-none border-0 shadow-none ring-0',
      body: 'flex-1 min-h-0 overflow-hidden p-0'
    }"
  >
    <template #body>
      <div class="flex h-full flex-col bg-default">
        <div class="min-h-0 flex-1 p-2 sm:p-4">
          <UCarousel
            ref="fullscreenCarousel"
            :items="galleryPhotos"
            arrows
            :duration="30"
            :prev="{ color: 'neutral', variant: 'ghost', class: 'z-10 size-11 shrink-0 justify-center rounded-full bg-white p-0 text-secondary-900 shadow-lg ring-1 ring-black/10 hover:bg-white active:bg-white disabled:opacity-40' }"
            :next="{ color: 'neutral', variant: 'ghost', class: 'z-10 size-11 shrink-0 justify-center rounded-full bg-white p-0 text-secondary-900 shadow-lg ring-1 ring-black/10 hover:bg-white active:bg-white disabled:opacity-40' }"
            :ui="{
              root: 'h-full min-h-0',
              viewport: 'h-full overflow-hidden rounded-2xl',
              container: 'ms-0 h-full min-h-0',
              item: 'h-full min-h-0 basis-full ps-0',
              prev: 'start-3 sm:start-3 top-1/2 -translate-y-1/2',
              next: 'end-3 sm:end-3 top-1/2 -translate-y-1/2'
            }"
            class="h-full w-full"
            @select="handleFullscreenCarouselSelect"
          >
            <template #default="{ item, index }">
              <div class="flex h-full w-full min-h-0 min-w-0 items-center justify-center">
                <img
                  v-if="!isPhotoFailed(item.id, 'full')"
                  :src="item.urlFull"
                  alt=""
                  class="max-h-full max-w-full min-h-0 min-w-0 object-contain select-none"
                  draggable="false"
                  loading="lazy"
                  @error="markPhotoFailed(item.id, 'full')"
                >
                <div
                  v-else
                  class="relative flex size-full flex-col items-center justify-center gap-3 overflow-hidden bg-[#f7f4f2]"
                >
                  <div class="absolute size-40 rounded-full bg-primary/15 blur-3xl" />
                  <div class="relative flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-white/90 shadow-sm">
                    <UIcon name="i-lucide-image" class="size-8 text-primary" />
                  </div>
                  <span class="relative text-sm font-medium text-muted">нет фото</span>
                </div>
              </div>
            </template>
          </UCarousel>
        </div>
      </div>
    </template>
  </UModal>
</template>
