<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs, watch } from 'vue'
import { initYmaps } from 'vue-yandex-maps'

export interface AddressSelectValue {
  address: string
  name: string
  description: string
  longitude: number
  latitude: number
}

interface AddressSelectItem extends AddressSelectValue {
  value: string
  label: string
}

interface AddressSelectProps {
  label?: string
  placeholder?: string
  help?: string
  hint?: string
  description?: string
  error?: string | boolean
  required?: boolean
}

interface YandexSearchFeature {
  properties: {
    name: string
    description: string
  }
  geometry?: {
    coordinates?: [number, number]
  }
}

interface YandexSearchApi {
  search: (options: {
    text: string
    type: ['toponyms']
    limit: number
  }) => Promise<YandexSearchFeature[]>
}

defineOptions({
  inheritAttrs: false
})

const props = withDefaults(defineProps<AddressSelectProps>(), {
  label: 'Адрес',
  placeholder: 'Улица и дом',
  help: undefined,
  hint: undefined,
  description: undefined,
  required: false
})

const model = defineModel<AddressSelectValue | null>({
  default: null
})

const MIN_QUERY_LENGTH = 3

const attrs = useAttrs()
const searchQuery = ref('')
const items = ref<AddressSelectItem[]>([])
const isLoading = ref(false)

let requestId = 0
let searchTimer: ReturnType<typeof setTimeout> | undefined

const selectedKey = computed({
  get() {
    return model.value ? addressKey(model.value) : null
  },
  set(value: string | null) {
    if (!value) {
      model.value = null
      return
    }

    const item = items.value.find(entry => entry.value === value)
    if (!item || (model.value && addressKey(model.value) === value)) {
      return
    }

    model.value = toPayload(item)
  }
})

watch(searchQuery, (value) => {
  if (searchTimer) {
    clearTimeout(searchTimer)
  }

  const query = value.trim()
  if (query.length < MIN_QUERY_LENGTH) {
    requestId += 1
    isLoading.value = false
    items.value = withSelected([])
    return
  }

  searchTimer = setTimeout(() => {
    void loadAddresses(query)
  }, 300)
})

watch(model, (value) => {
  if (!value) {
    return
  }

  items.value = withSelected(items.value)
}, { immediate: true })

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer)
  }
  requestId += 1
})

function addressKey(value: Pick<AddressSelectValue, 'longitude' | 'latitude'>) {
  return `${value.longitude},${value.latitude}`
}

function toPayload(item: AddressSelectItem): AddressSelectValue {
  return {
    address: item.address,
    name: item.name,
    description: item.description,
    longitude: item.longitude,
    latitude: item.latitude
  }
}

function toItem(value: AddressSelectValue): AddressSelectItem {
  return {
    ...value,
    label: value.name || value.address,
    value: addressKey(value)
  }
}

function withSelected(next: AddressSelectItem[]) {
  if (!model.value) {
    return next
  }

  const selected = toItem(model.value)
  if (next.some(item => item.value === selected.value)) {
    return next
  }

  return [selected, ...next]
}

function toAddress(feature: YandexSearchFeature): AddressSelectItem | null {
  const coordinates = feature.geometry?.coordinates
  if (!coordinates) {
    return null
  }

  const [longitude, latitude] = coordinates
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    return null
  }

  const name = feature.properties.name
  const description = feature.properties.description

  return toItem({
    name,
    description,
    address: [description, name].filter(Boolean).join(', '),
    longitude,
    latitude
  })
}

async function loadAddresses(query: string) {
  const currentRequestId = ++requestId
  isLoading.value = true

  try {
    await initYmaps()
    const ymaps = (globalThis as typeof globalThis & { ymaps3?: YandexSearchApi }).ymaps3
    const features = await ymaps?.search({
      text: query,
      type: ['toponyms'],
      limit: 7
    })

    if (currentRequestId !== requestId) {
      return
    }

    const next: AddressSelectItem[] = []
    for (const feature of features ?? []) {
      const item = toAddress(feature)
      if (item && !next.some(entry => entry.value === item.value)) {
        next.push(item)
      }
    }
    items.value = withSelected(next)
  } catch {
    if (currentRequestId !== requestId) {
      return
    }
    items.value = withSelected([])
  } finally {
    if (currentRequestId === requestId) {
      isLoading.value = false
    }
  }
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
    <UInputMenu
      v-model="selectedKey"
      v-model:search-term="searchQuery"
      v-bind="attrs"
      :items="items"
      value-key="value"
      label-key="label"
      description-key="description"
      ignore-filter
      clear
      size="xl"
      icon="i-lucide-map-pin"
      :loading="isLoading"
      :placeholder="props.placeholder"
      :ui="{
        base: 'min-h-14 rounded-2xl text-base',
        leadingIcon: 'size-5 text-primary',
        item: 'px-3 py-3',
        content: 'rounded-2xl'
      }"
      class="w-full"
    >
      <template #item-leading>
        <UIcon name="i-lucide-map-pin" class="size-5 shrink-0 text-primary" />
      </template>
      <template #empty>
        <span class="flex items-center gap-2 text-sm text-muted">
          <UIcon
            :name="isLoading ? 'i-lucide-loader-circle' : 'i-lucide-search'"
            class="size-4 shrink-0"
            :class="{ 'animate-spin': isLoading }"
          />
          {{ isLoading ? 'Ищем адрес…' : searchQuery.trim().length < MIN_QUERY_LENGTH ? 'Введите адрес' : 'Адреса не найдены' }}
        </span>
      </template>
    </UInputMenu>
  </UFormField>
</template>
