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
  timeSourceValue?: string
}>(), {
  description: undefined,
  required: false,
  clearable: false,
  timeSourceValue: ''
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
const { dateTimeModel: timeSourceModel } = useDateTime(computed({
  get: () => props.timeSourceValue,
  set: () => undefined
}))

const isOpen = ref(false)
const draftDateTime = ref<Date | null>(null)

function cloneDate(value: Date | null) {
  return value ? new Date(value.getTime()) : null
}

function applyTimeFromSource(target: Date | null, source: Date | null) {
  if (!target || !source) {
    return cloneDate(target)
  }

  const nextDate = cloneDate(target)

  if (!nextDate) {
    return null
  }

  nextDate.setHours(
    source.getHours(),
    source.getMinutes(),
    source.getSeconds(),
    source.getMilliseconds()
  )

  return nextDate
}

function syncDraftFromModel() {
  if (dateTimeModel.value) {
    draftDateTime.value = cloneDate(dateTimeModel.value)
    return
  }

  draftDateTime.value = cloneDate(timeSourceModel.value)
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

watch(draftDateTime, (value) => {
  if (!isOpen.value || model.value.trim() || !timeSourceModel.value || !value) {
    return
  }

  const nextValue = applyTimeFromSource(value, timeSourceModel.value)

  if (nextValue?.getTime() === value.getTime()) {
    return
  }

  draftDateTime.value = nextValue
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
        size="md"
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
                color="orange"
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
