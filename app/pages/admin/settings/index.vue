<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'

import { computed, ref } from 'vue'

import { useAuth } from '~/common/auth/useAuth'
import { adminSettingsItems } from '~/common/admin/navigation'
import AdminDeliverySettingsModal from '~/modules/admin/settings/components/AdminDeliverySettingsModal.vue'

definePageMeta({
  layout: 'admin',
  title: 'Настройки',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})

const auth = useAuth()
const isDeliveryModalOpen = ref(false)

const deliveryCard = {
  label: 'Доставка',
  description: 'Бесплатный радиус, цена за километр и максимальная дистанция доставки.',
  icon: 'i-lucide-truck'
}

const linkItems = computed(() => adminSettingsItems.filter(item => Boolean(item.to)))
</script>

<template>
  <section class="space-y-6">
    <div class="space-y-2">
      <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        Настройки
      </h2>
      <p class="text-sm text-muted">
        Разделы, которые настраиваются отдельно от карточек товаров.
      </p>
    </div>

    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <NuxtLink
        v-for="item in linkItems"
        :key="item.to"
        :to="item.to"
        class="group rounded-2xl border border-default bg-default p-5 shadow-sm transition hover:border-primary/30 hover:bg-primary/5"
      >
        <div class="space-y-4">
          <div class="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <UIcon
              :name="item.icon"
              class="size-6"
            />
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between gap-3">
              <h3 class="text-lg font-semibold text-highlighted">
                {{ item.label }}
              </h3>
              <UIcon
                name="i-lucide-arrow-up-right"
                class="size-5 text-muted transition group-hover:text-primary"
              />
            </div>

            <p class="text-sm text-muted">
              {{ item.description }}
            </p>
          </div>
        </div>
      </NuxtLink>

      <button
        v-if="auth.isAdmin"
        type="button"
        class="group rounded-2xl border border-default bg-default p-5 text-left shadow-sm transition hover:border-primary/30 hover:bg-primary/5"
        @click="isDeliveryModalOpen = true"
      >
        <div class="space-y-4">
          <div class="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <UIcon
              :name="deliveryCard.icon"
              class="size-6"
            />
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between gap-3">
              <h3 class="text-lg font-semibold text-highlighted">
                {{ deliveryCard.label }}
              </h3>
              <UIcon
                name="i-lucide-pencil"
                class="size-5 text-muted transition group-hover:text-primary"
              />
            </div>

            <p class="text-sm text-muted">
              {{ deliveryCard.description }}
            </p>
          </div>
        </div>
      </button>
    </div>

    <AdminDeliverySettingsModal v-model:open="isDeliveryModalOpen" />
  </section>
</template>
