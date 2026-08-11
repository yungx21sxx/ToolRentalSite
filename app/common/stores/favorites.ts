import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

function normalizeUuidList(values: string[]) {
  return Array.from(new Set(
    values
      .map(value => value.trim())
      .filter(Boolean)
  ))
}

export const useFavoritesStore = defineStore(
  'favorites',
  () => {
    const uuids = ref<string[]>([])

    const count = computed(() => {
      return uuids.value.length
    })

    function replace(nextUuids: string[]) {
      uuids.value = normalizeUuidList(nextUuids)
    }

    function add(uuid: string) {
      const normalizedUuid = uuid.trim()

      if (!normalizedUuid || uuids.value.includes(normalizedUuid)) {
        return
      }

      uuids.value.push(normalizedUuid)
    }

    function remove(uuid: string) {
      uuids.value = uuids.value.filter(item => item !== uuid)
    }

    function has(uuid: string) {
      return uuids.value.includes(uuid)
    }

    function toggle(uuid: string) {
      if (has(uuid)) {
        remove(uuid)
        return
      }

      add(uuid)
    }

    function clear() {
      uuids.value = []
    }

    return {
      uuids,
      count,
      replace,
      add,
      remove,
      has,
      toggle,
      clear
    }
  },
  {
    persist: {
      key: 'favorites',
      storage: piniaPluginPersistedstate.cookies({
        sameSite: 'lax',
        path: '/'
      }),
      pick: ['uuids']
    }
  }
)
