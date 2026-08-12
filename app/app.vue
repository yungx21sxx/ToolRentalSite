<script setup>
onMounted(async () => {
  void import('v-calendar/style.css')
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
