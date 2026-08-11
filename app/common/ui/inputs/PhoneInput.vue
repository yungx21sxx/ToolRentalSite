<script setup lang="ts">
import { computed, useAttrs, watch } from 'vue'

defineOptions({
  inheritAttrs: false
})

const props = withDefaults(defineProps<PhoneInputProps>(), {
  label: 'Номер телефона',
  placeholder: '+7 (___) ___-__-__',
  help: undefined,
  hint: undefined,
  description: undefined,
  error: false,
  required: false
})

interface PhoneInputProps {
  label?: string
  placeholder?: string
  help?: string
  hint?: string
  description?: string
  error?: string | boolean
  required?: boolean
}

const model = defineModel<string>({
  default: ''
})

const attrs = useAttrs()

const displayPhoneNumber = computed({
  get() {
    return formatPhoneNumber(model.value)
  },
  set(value: string) {
    model.value = normalizePhoneNumber(value)
  }
})

watch(
  model,
  (value) => {
    const normalizedValue = normalizePhoneNumber(value)

    if (value !== normalizedValue) {
      model.value = normalizedValue
    }
  },
  { immediate: true }
)

function normalizePhoneNumber(value: string | null | undefined) {
  const digits = (value ?? '').replace(/\D/g, '')

  if (!digits) {
    return ''
  }

  const normalizedDigits
    = digits.startsWith('8')
      ? `7${digits.slice(1)}`
      : digits.startsWith('7')
        ? digits
        : `7${digits}`

  return `+${normalizedDigits.slice(0, 11)}`
}

function formatPhoneNumber(value: string | null | undefined) {
  const normalizedValue = normalizePhoneNumber(value)
  const digits = normalizedValue.replace(/\D/g, '')

  if (!digits) {
    return ''
  }

  const parts = digits.slice(1)
  let formatted = '+7'

  if (parts.length > 0) {
    formatted += ` (${parts.slice(0, 3)}`
  }
  if (parts.length >= 3) {
    formatted += `) ${parts.slice(3, 6)}`
  }
  if (parts.length >= 6) {
    formatted += `-${parts.slice(6, 8)}`
  }
  if (parts.length >= 8) {
    formatted += `-${parts.slice(8, 10)}`
  }

  return formatted
}
</script>

<template>
  <UFormField
    :name="typeof attrs.name === 'string' ? attrs.name : undefined"
    :label="props.label"
    :help="props.help"
    :hint="props.hint"
    :description="props.description"
    :error="props.error"
    :required="props.required"
  >
    <UInput
      v-model="displayPhoneNumber"
      v-bind="attrs"
      type="tel"
      :placeholder="props.placeholder"
      class="w-full"
    />
  </UFormField>
</template>
