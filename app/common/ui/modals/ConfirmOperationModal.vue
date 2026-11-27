<script lang="ts" setup>
import { computed, ref } from 'vue'
import { ApiError } from '~/common/api/client'

type OperationCallback = () => void | Promise<void> | undefined

interface ConfirmOperationConfig {
  title: string
  subtitle: string
  confirmText: string
  cancelText: string
  onCancel?: OperationCallback
  onConfirm?: OperationCallback
}

const props = defineProps<{
  operation: ConfirmOperationConfig
}>()

const isOpen = defineModel<boolean>('open', {
  default: false
})

const errorMessage = ref<string | null>(null)
const isConfirmLoading = ref(false)
const isCancelLoading = ref(false)

const isBusy = computed(() => {
  return isConfirmLoading.value || isCancelLoading.value
})

async function runAction(type: 'confirm' | 'cancel') {
  if (isBusy.value) {
    return
  }

  const callback = type === 'confirm'
    ? props.operation.onConfirm
    : props.operation.onCancel

  if (type === 'confirm') {
    isConfirmLoading.value = true
  } else {
    isCancelLoading.value = true
  }

  try {
    await callback?.()
    isOpen.value = false
  } catch (error) {
    if (error instanceof ApiError) {
      errorMessage.value = error.statusMessage
    } else {
      errorMessage.value = 'Произошла ошибка при выполнении операции'
    }
    console.error(`Confirm operation modal ${type} action failed`, error)
  } finally {
    isConfirmLoading.value = false
    isCancelLoading.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :dismissible="!isBusy"
    :title="operation.title"
    :description="operation.subtitle"
    :ui="{
      content: 'sm:max-w-md',
      body: 'p-5 sm:p-6'
    }"
  >
    <template #body>
      <slot />
      <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <UButton
          type="button"
          color="neutral"
          variant="outline"
          class="justify-center"
          :disabled="isBusy"
          :loading="isCancelLoading"
          @click="runAction('cancel')"
        >
          {{ operation.cancelText }}
        </UButton>

        <UButton
          type="button"
          color="error"
          class="justify-center"
          :disabled="isBusy"
          :loading="isConfirmLoading"
          @click="runAction('confirm')"
        >
          {{ operation.confirmText }}
        </UButton>
      </div>
      <UAlert
        v-if="errorMessage"
        :title="errorMessage"
        color="error"
        variant="subtle"
        class="mt-4"
      />
    </template>
  </UModal>
</template>
