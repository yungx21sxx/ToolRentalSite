<script lang="ts" setup>
import { onMounted, ref, watch } from 'vue'

import { createProductQrDataUrl } from '../product-label'

const props = defineProps<{
  productId: string
  printing: boolean
}>()

const emit = defineEmits<{
  print: []
}>()

const qrDataUrl = ref('')
const qrPending = ref(false)
const qrFailed = ref(false)
let requestId = 0

async function loadQr() {
  const currentRequest = ++requestId
  qrPending.value = true
  qrFailed.value = false

  try {
    const nextQrDataUrl = await createProductQrDataUrl(props.productId)

    if (currentRequest !== requestId) {
      return
    }

    qrDataUrl.value = nextQrDataUrl
  } catch {
    if (currentRequest !== requestId) {
      return
    }

    qrDataUrl.value = ''
    qrFailed.value = true
  } finally {
    if (currentRequest === requestId) {
      qrPending.value = false
    }
  }
}

onMounted(() => {
  loadQr()
})

watch(() => props.productId, () => {
  loadQr()
})
</script>

<template>
  <article class="rounded-2xl border border-default bg-default p-5 shadow-sm">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-4">
        <div class="flex size-40 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-default bg-white p-2">
          <img
            v-if="qrDataUrl"
            :src="qrDataUrl"
            alt="QR-код карточки товара"
            class="size-full"
          >
          <USkeleton
            v-else-if="qrPending"
            class="size-full rounded-lg"
          />
          <UIcon
            v-else
            name="i-lucide-qr-code"
            class="size-8 text-muted"
          />
        </div>

        <div class="min-w-0">
          <p class="text-sm font-medium text-highlighted">
            QR-код
          </p>
          <p class="mt-1 text-sm text-muted">
            Ссылка на карточку товара в админке
          </p>
          <p
            v-if="qrFailed"
            class="mt-1 text-sm text-error"
          >
            Не удалось построить QR.
          </p>
        </div>
      </div>

      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-printer"
        class="rounded-xl"
        :loading="printing"
        @click="emit('print')"
      >
        Печать
      </UButton>
    </div>
  </article>
</template>
