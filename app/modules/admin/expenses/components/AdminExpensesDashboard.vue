<script lang="ts" setup>
import { ref } from 'vue'

import AdminExpenseForm from './AdminExpenseForm.vue'
import AdminExpensesTable from './AdminExpensesTable.vue'

const refreshVersion = ref(0)
const isCreateExpenseModalOpen = ref(false)

function handleCreated() {
  refreshVersion.value += 1
  isCreateExpenseModalOpen.value = false
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-2">
        <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          Расходы
        </h2>
        <p class="text-sm text-muted">
          Ведите журнал расходов, создавайте новые записи по группам и ниже сразу отслеживайте сумму и историю по фильтрам.
        </p>
      </div>

      <UButton
        icon="i-lucide-plus"
        class="justify-center rounded-2xl"
        @click="isCreateExpenseModalOpen = true"
      >
        Создать расход
      </UButton>
    </div>

    <AdminExpensesTable :refresh-version="refreshVersion" />

    <UModal
      v-model:open="isCreateExpenseModalOpen"
      title="Создание расхода"
      description="Заполните запись, выберите существующую группу или создайте новую прямо в форме."
      :ui="{
        content: 'sm:max-w-3xl',
        body: 'p-5 sm:p-6'
      }"
    >
      <template #body>
        <AdminExpenseForm
          in-modal
          @created="handleCreated"
          @cancel="isCreateExpenseModalOpen = false"
        />
      </template>
    </UModal>
  </div>
</template>
