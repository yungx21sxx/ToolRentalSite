<script lang="ts" setup>
import type { ProductLabelDocumentData } from '../product-label'

import '../assets/product-label-document.css'

defineProps<{
  label: ProductLabelDocumentData
}>()

function labelText(value: string | null) {
  const trimmed = value?.trim()

  return trimmed || '—'
}
</script>

<template>
  <article class="product-label-page">
    <div class="product-label-card">
      <img
        :src="label.qrDataUrl"
        alt=""
      >
      <p class="product-label-name">
        {{ label.name }}
      </p>
      <p class="product-label-row">
        Артикул: {{ labelText(label.sku) }}
      </p>
      <p class="product-label-row">
        Инв. номер: {{ labelText(label.inventoryNumber) }}
      </p>
    </div>
  </article>
</template>
