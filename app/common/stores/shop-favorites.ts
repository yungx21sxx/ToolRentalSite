import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

function normalizeSlugList(values: string[]) {
  return Array.from(new Set(
    values
      .map(value => value.trim())
      .filter(Boolean)
  ))
}

export const useShopFavoritesStore = defineStore(
  'shop-favorites',
  () => {
    const slugs = ref<string[]>([])

    const count = computed(() => slugs.value.length)

    function has(slug: string) {
      return slugs.value.includes(slug)
    }

    function add(slug: string) {
      const normalizedSlug = slug.trim()

      if (!normalizedSlug || has(normalizedSlug)) {
        return
      }

      slugs.value.push(normalizedSlug)
    }

    function remove(slug: string) {
      slugs.value = slugs.value.filter(item => item !== slug)
    }

    function toggle(slug: string) {
      if (has(slug)) {
        remove(slug)
        return
      }

      add(slug)
    }

    function clear() {
      slugs.value = []
    }

    return {
      slugs,
      count,
      has,
      add,
      remove,
      toggle,
      clear,
      replace(nextSlugs: string[]) {
        slugs.value = normalizeSlugList(nextSlugs)
      }
    }
  },
  {
    persist: {
      key: 'shop-favorites',
      storage: piniaPluginPersistedstate.cookies({
        sameSite: 'lax',
        path: '/'
      }),
      pick: ['slugs']
    }
  }
)
