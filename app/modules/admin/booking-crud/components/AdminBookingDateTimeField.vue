<script lang="ts" setup>
import { DatePicker as VDatePicker } from 'v-calendar'
import { computed, ref, watch } from 'vue'

import { useDateTime } from '../composables/useDateTime'

const props = withDefaults(defineProps<{
  label: string
  name: string
  description?: string
  required?: boolean
  clearable?: boolean
}>(), {
  description: undefined,
  required: false,
  clearable: false
})

const model = defineModel<string>({
  default: ''
})

const {
  dateTimeModel,
  formattedValue
} = useDateTime(computed({
  get: () => model.value,
  set: value => model.value = value
}))

const isOpen = ref(false)
const draftDateTime = ref<Date | null>(null)

function cloneDate(value: Date | null) {
  return value ? new Date(value.getTime()) : null
}

function syncDraftFromModel() {
  draftDateTime.value = cloneDate(dateTimeModel.value)
}

function resetDraft() {
  draftDateTime.value = null
}

function applyDraft() {
  dateTimeModel.value = cloneDate(draftDateTime.value)
  isOpen.value = false
}

watch(isOpen, (open) => {
  if (open) {
    syncDraftFromModel()
  }
})
</script>

<template>
  <UFormField
    :label="props.label"
    :name="props.name"
    :description="props.description"
    :required="props.required"
  >
    <div class="space-y-2">
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        size="lg"
        icon="i-lucide-calendar-days"
        class="w-full justify-start"
        @click="isOpen = true"
      >
        <span class="truncate">
          {{ formattedValue }}
        </span>
      </UButton>

      <UModal
        v-model:open="isOpen"
        :dismissible="true"
        :title="props.label"
        description="Выберите дату и время, затем сохраните изменения."
        :ui="{
          content: 'sm:max-w-[420px]',
          body: 'p-5 sm:p-6'
        }"
      >
        <template #body>
          <div class="space-y-4">
            <div class="rounded-2xl border border-default bg-default p-3 sm:p-4">
              <VDatePicker
                v-model="draftDateTime"
                mode="dateTime"
                locale="ru"
                color="red"
                transparent
                borderless
                expanded
                is24hr
                :time-accuracy="2"
              />
            </div>

            <div class="flex flex-wrap gap-2">
              <UButton
                type="button"
                color="neutral"
                variant="outline"
                @click="resetDraft()"
              >
                Сбросить
              </UButton>

              <UButton
                type="button"
                color="primary"
                @click="applyDraft()"
              >
                Сохранить
              </UButton>
            </div>
          </div>
        </template>
      </UModal>
    </div>
  </UFormField>
</template>
