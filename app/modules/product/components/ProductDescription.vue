<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed } from 'vue'

import { useProductStore } from '~/modules/product/stores/product'

const productStore = useProductStore()
const { item: product } = storeToRefs(productStore)

function hasMeaningfulDescription(value: string | null | undefined) {
  if (!value) {
    return false
  }

  if (/<(?:img|video|iframe|table|pre|code)\b/i.test(value)) {
    return true
  }

  const normalizedText = value
    .replace(/&nbsp;/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(?:p|div|span)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, '')

  return normalizedText.length > 0
}

const hasProductDescription = computed(() => {
  return hasMeaningfulDescription(product.value?.descriptionHTML)
})
</script>

<template>
  <div
    v-if="product"
    class="rounded-3xl border border-default bg-default p-5 sm:p-6"
  >
    <div class="space-y-2">
      <h2 class="text-xl font-semibold text-highlighted">
        Описание
      </h2>
      <p class="text-sm text-muted">
        Основная информация по инструменту и условиям аренды.
      </p>
    </div>

    <div
      v-if="hasProductDescription"
      class="product-description-content mt-5"
      v-html="product.descriptionHTML"
    />

    <UAlert
      v-else
      class="mt-4"
      title="Описание для этого товара пока не заполнено."
      color="neutral"
      variant="outline"
    />
  </div>
</template>

<style>
.product-description-content {
  color: rgb(var(--ui-text-highlighted));
  font-size: 0.95rem;
  line-height: 1.7;
}

.product-description-content > *:first-child {
  margin-top: 0;
}

.product-description-content > *:last-child {
  margin-bottom: 0;
}

.product-description-content h1,
.product-description-content h2,
.product-description-content h3,
.product-description-content h4 {
  color: rgb(var(--ui-text-highlighted));
  font-weight: 700;
  line-height: 1.25;
  margin: 1.25em 0 0.6em;
}

.product-description-content h1 {
  font-size: 1.5rem;
}

.product-description-content h2 {
  font-size: 1.25rem;
}

.product-description-content h3,
.product-description-content h4 {
  font-size: 1.125rem;
}

.product-description-content p,
.product-description-content ul,
.product-description-content ol,
.product-description-content blockquote {
  margin: 0.85em 0;
}

.product-description-content ul,
.product-description-content ol {
  padding-left: 1.35rem;
}

.product-description-content ul {
  list-style: disc;
}

.product-description-content ol {
  list-style: decimal;
}

.product-description-content li + li {
  margin-top: 0.35rem;
}

.product-description-content strong {
  color: rgb(var(--ui-text-highlighted));
  font-weight: 600;
}

.product-description-content a {
  color: rgb(var(--ui-color-primary-500));
  text-decoration: underline;
  text-underline-offset: 0.18em;
}

.product-description-content blockquote {
  border-left: 3px solid rgb(var(--ui-color-primary-500) / 0.2);
  color: rgb(var(--ui-text-muted));
  padding-left: 1rem;
}

.product-description-content hr {
  border: 0;
  border-top: 1px solid rgb(var(--ui-border));
  margin: 1.25rem 0;
}

.product-description-content img {
  border-radius: 1rem;
  display: block;
  height: auto;
  margin: 1rem 0;
  max-width: 100%;
}
</style>
