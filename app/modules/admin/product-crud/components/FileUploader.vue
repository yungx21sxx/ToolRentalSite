<script setup lang="ts">
import type { PhotoUploadResponse } from '#shared/types/admin/product-crud'

import { reactive, ref } from 'vue'
import { VueDraggableNext } from 'vue-draggable-next'

const props = withDefaults(defineProps<{
  productId?: string
  disabled?: boolean
  disabledReason?: string
}>(), {
  productId: undefined,
  disabled: false,
  disabledReason: 'Сначала сохраните товар, затем можно будет загрузить фотографии.'
})

const photos = defineModel<PhotoUploadResponse[]>({
  required: true
})

const files = ref<File[]>([])
const isUploading = ref(false)
const isDeletingId = ref<string | null>(null)
const isRotatingId = ref<string | null>(null)
const refreshKeys = reactive<Record<string, number>>({})

function getPreviewUrl(url: string, photoId: string) {
  const refreshKey = refreshKeys[photoId]

  if (!refreshKey) {
    return url
  }

  return `${url}?t=${refreshKey}`
}

async function uploadPhotos() {
  if (props.disabled || isUploading.value || !files.value.length) {
    return
  }

  const formData = new FormData()

  for (const file of files.value) {
    formData.append('photos', file)
  }

  isUploading.value = true

  try {
    const response = await $fetch<PhotoUploadResponse[]>('/api/admin/photo/upload-photos', {
      method: 'POST',
      query: {
        productId: props.productId,
        startPosition: photos.value.length
      },
      body: formData
    })

    photos.value.push(...response)
    files.value = []
  } finally {
    isUploading.value = false
  }
}

async function rotatePhoto(target: 'left' | 'right', photoId: string) {
  if (props.disabled || isRotatingId.value) {
    return
  }

  isRotatingId.value = photoId

  try {
    const response = await $fetch<Pick<PhotoUploadResponse, 'id' | 'urlMin' | 'urlFull' | 'rotation'>>('/api/admin/photo/rotate', {
      method: 'POST',
      body: {
        target,
        photoId
      }
    })

    const photo = photos.value.find(item => item.id === photoId)

    if (photo) {
      photo.urlMin = response.urlMin
      photo.urlFull = response.urlFull
      photo.rotation = response.rotation
      refreshKeys[photoId] = Date.now()
    }
  } finally {
    isRotatingId.value = null
  }
}

async function deletePhoto(photoId: string) {
  if (props.disabled || isDeletingId.value) {
    return
  }

  isDeletingId.value = photoId

  try {
    await $fetch(`/api/admin/photo/${photoId}`, {
      method: 'DELETE'
    })

    photos.value = photos.value.filter(photo => photo.id !== photoId)
    delete refreshKeys[photoId]
  } finally {
    isDeletingId.value = null
  }
}
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
    <div class="space-y-2">
      <h3 class="text-lg font-semibold text-highlighted">
        Фотографии товара
      </h3>
      <p class="text-sm text-muted">
        Загружайте изображения, меняйте их порядок перетаскиванием и поворачивайте при необходимости.
      </p>
    </div>

    <UAlert
      v-if="disabled"
      color="neutral"
      variant="soft"
      icon="i-lucide-image-plus"
      class="mt-4"
      :description="disabledReason"
    />

    <template v-else>
      <div class="mt-4 space-y-4">
        <UFileUpload
          v-model="files"
          label="Фотографии товара"
          multiple
          layout="list"
          :disabled="isUploading"
          :interactive="!isUploading"
          class="w-full"
        />

        <div class="flex flex-wrap gap-3">
          <UButton
            type="button"
            :loading="isUploading"
            :disabled="isUploading || !files.length"
            icon="i-lucide-upload"
            class="rounded-2xl"
            @click="uploadPhotos"
          >
            Загрузить фотографии
          </UButton>

          <UButton
            v-if="files.length"
            type="button"
            color="neutral"
            variant="outline"
            class="rounded-2xl"
            :disabled="isUploading"
            @click="files = []"
          >
            Очистить список
          </UButton>
        </div>
      </div>

      <div
        v-if="photos.length"
        class="mt-5"
      >
        <p class="text-sm text-muted">
          Первая фотография в списке станет обложкой товара после сохранения формы.
        </p>

        <VueDraggableNext
          v-model="photos"
          class="mt-4 grid gap-3 grid-cols-2 xl:grid-cols-4"
        >
          <div
            v-for="photo in photos"
            :key="photo.id"
            class="overflow-hidden rounded-2xl border border-default bg-neutral-50"
          >
            <div
              class="h-44 bg-cover bg-center"
              :style="{
                backgroundImage: `url('${getPreviewUrl(photo.urlMin, photo.id)}')`
              }"
            />

            <div class="space-y-3 p-3">
              <div class="flex items-center justify-between gap-3">
                <span class="text-xs text-muted">
                  Позиция: {{ photos.findIndex(item => item.id === photo.id) + 1 }}
                </span>
                <span class="text-xs text-muted">
                  Поворот: {{ photo.rotation }}°
                </span>
              </div>

              <div class="flex flex-wrap gap-2">
                <UButton
                  type="button"
                  color="neutral"
                  variant="outline"
                  size="sm"
                  icon="i-lucide-rotate-ccw"
                  class="rounded-xl"
                  :loading="isRotatingId === photo.id"
                  :disabled="Boolean(isRotatingId) || Boolean(isDeletingId)"
                  @click="rotatePhoto('left', photo.id)"
                >
                  Влево
                </UButton>

                <UButton
                  type="button"
                  color="neutral"
                  variant="outline"
                  size="sm"
                  icon="i-lucide-rotate-cw"
                  class="rounded-xl"
                  :loading="isRotatingId === photo.id"
                  :disabled="Boolean(isRotatingId) || Boolean(isDeletingId)"
                  @click="rotatePhoto('right', photo.id)"
                >
                  Вправо
                </UButton>

                <UButton
                  type="button"
                  color="error"
                  variant="soft"
                  size="sm"
                  icon="i-lucide-trash-2"
                  class="rounded-xl"
                  :loading="isDeletingId === photo.id"
                  :disabled="Boolean(isRotatingId) || Boolean(isDeletingId)"
                  @click="deletePhoto(photo.id)"
                >
                  Удалить
                </UButton>
              </div>
            </div>
          </div>
        </VueDraggableNext>
      </div>
    </template>
  </div>
</template>
