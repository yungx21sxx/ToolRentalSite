<script lang="ts" setup>
defineProps<{
  catalogTo?: string
}>()
</script>

<template>
  <div class="rounded-3xl border border-dashed border-default bg-default p-8 text-center">
    <h2 class="text-xl font-semibold text-highlighted">
      Корзина пока пустая
    </h2>
    <p class="mt-2 text-sm text-muted">
      Добавьте товары из каталога или со страницы товара.
    </p>
    <div class="mt-5 flex justify-center">
      <UButton
        :to="catalogTo || '/catalog'"
        size="lg"
        class="rounded-2xl"
      >
        Перейти в каталог
      </UButton>
    </div>
  </div>
</template>
