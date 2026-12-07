<script lang="ts" setup>
import type { BookingDeposit, BookingDepositResponse } from '#shared/types/admin/response/booking-deposit.response'
import { computed, onMounted, ref, watch } from 'vue'
import { BookingStatus } from '#shared/enums/bookings'

import { ApiError, apiFetch } from '~/common/api/client'
import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import { formatDateTime } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { useAdminBookingFormStore } from '../stores/booking-form'

const props = defineProps<{
  bookingId?: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'confirmInProgress': []
  'answerDepositReturn': [returned: boolean, comment: string]
}>()

const askInProgress = defineModel<boolean>('askInProgress', {
  default: false
})

const askReturn = defineModel<boolean>('askReturn', {
  default: false
})

const bookingFormStore = useAdminBookingFormStore()
const deposit = ref<BookingDeposit | null>(null)
const loadError = ref('')
const isAcceptOpen = ref(false)
const isReturnOpen = ref(false)
const acceptAmount = ref(0)
const returnAmount = ref(0)
const returnComment = ref('')

function readDepositAmount() {
  return deposit.value && !deposit.value.returnedAt
    ? deposit.value.acceptedAmount
    : Number(bookingFormStore.state.deposit) || 0
}

watch(askInProgress, (open) => {
  if (open) {
    acceptAmount.value = readDepositAmount()
  }
})

watch(askReturn, (open) => {
  if (open) {
    returnAmount.value = readDepositAmount()
    returnComment.value = deposit.value?.comment ?? ''
  }
})

function requireAmount(amount: number) {
  const nextAmount = Math.floor(Number(amount) || 0)

  if (nextAmount < 1) {
    throw new ApiError({
      statusCode: 400,
      statusMessage: 'Укажите сумму больше нуля.'
    })
  }

  return nextAmount
}

function publishOpenState() {
  emit('update:open', Boolean(deposit.value && !deposit.value.returnedAt))
}

if (props.bookingId) {
  const {
    data,
    error
  } = await useAsyncData(
    () => `admin-booking-deposit:${props.bookingId}`,
    () => apiFetch<BookingDepositResponse>(`/api/admin/bookings/${props.bookingId}/deposit`)
  )

  deposit.value = data.value?.deposit ?? null
  loadError.value = error.value?.message || ''
}

publishOpenState()

onMounted(() => {
  publishOpenState()
})

const depositAmount = computed(() => Number(bookingFormStore.state.deposit) || 0)
const depositLocked = computed(() => Boolean(deposit.value && !deposit.value.returnedAt))
const canAccept = computed(() => {
  return Boolean(props.bookingId)
    && bookingFormStore.state.status !== BookingStatus.Closed
    && !depositLocked.value
    && depositAmount.value > 0
})

const acceptOperation = computed(() => ({
  title: 'Принять залог?',
  subtitle: `Будет зафиксирована сумма ${formatPrice(bookingFormStore.state.deposit)} ₽.`,
  confirmText: 'Принять',
  cancelText: 'Отмена',
  onConfirm: async () => {
    deposit.value = await apiFetch<BookingDeposit>(`/api/admin/bookings/${props.bookingId}/deposit`, {
      method: 'POST',
      body: {
        amount: Number(bookingFormStore.state.deposit) || 0
      }
    })
    publishOpenState()
  }
}))

const inProgressOperation = computed(() => ({
  title: 'Залог уже у вас?',
  subtitle: 'Укажите сумму, которую приняли. Статус «В работе» сохранится вместе с ней.',
  confirmText: 'Да, залог принят',
  cancelText: 'Нет',
  onConfirm() {
    bookingFormStore.state.deposit = requireAmount(acceptAmount.value)
    emit('confirmInProgress')
  }
}))

const closeReturnOperation = computed(() => ({
  title: 'Залог вернули клиенту?',
  subtitle: 'Укажите сумму возврата. «Да» сохранит её вместе с закрытием брони.',
  confirmText: 'Да, вернули',
  cancelText: 'Нет, ещё у нас',
  onConfirm() {
    bookingFormStore.state.deposit = requireAmount(returnAmount.value)
    emit('answerDepositReturn', true, returnComment.value.trim())
  },
  onCancel() {
    emit('answerDepositReturn', false, returnComment.value.trim())
  }
}))

const returnOperation = computed(() => ({
  title: 'Вернуть залог?',
  subtitle: deposit.value
    ? `Будет отмечен возврат ${formatPrice(deposit.value.acceptedAmount)} ₽. Бронь при этом не закроется.`
    : '',
  confirmText: 'Вернуть',
  cancelText: 'Отмена',
  onConfirm: async () => {
    deposit.value = await apiFetch<BookingDeposit>(`/api/admin/bookings/${props.bookingId}/deposit/return`, {
      method: 'POST'
    })
    publishOpenState()
  }
}))
</script>

<template>
  <section class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
    <div class="flex flex-col gap-5">
      <div class="min-w-0 flex-1 space-y-3">
        <div>
          <h3 class="text-lg font-semibold tracking-tight text-highlighted">
            Залог
          </h3>
          <p class="mt-1.5 text-sm leading-relaxed text-muted">
            Сумма считается по товарам. Её можно поправить до приёма денег.
          </p>
        </div>

        <UFormField
          label="Сумма залога"
          name="deposit"
        >
          <UInputNumber
            v-model="bookingFormStore.state.deposit"
            :min="1"
            :disabled="depositLocked"
            size="md"
            class="max-w-xs"
          />
        </UFormField>
      </div>

      <div class="min-w-0 flex-1 space-y-3">
        <p
          v-if="loadError"
          class="text-sm text-error"
        >
          {{ loadError }}
        </p>
        <p
          v-else-if="!bookingId"
          class="text-sm text-muted"
        >
          «В работе» спросит, принят ли залог, и сохранит его вместе с бронью.
        </p>
        <p
          v-else-if="!deposit && depositAmount < 1"
          class="text-sm text-muted"
        >
          Укажите сумму залога больше нуля.
        </p>
        <p
          v-else-if="!deposit"
          class="text-sm text-muted"
        >
          Деньги ещё не приняты.
        </p>
        <div
          v-else
          class="rounded-2xl bg-elevated/70 p-4"
        >
          <p class="text-sm font-medium text-highlighted">
            {{ deposit.returnedAt ? 'Залог возвращён' : 'Залог у нас' }}
          </p>

          <dl class="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <dt class="text-xs text-muted">
                Принят
              </dt>
              <dd class="mt-1 text-sm font-medium text-highlighted">
                {{ formatPrice(deposit.acceptedAmount) }} ₽
              </dd>
              <dd class="mt-0.5 text-xs text-muted">
                {{ formatDateTime(deposit.acceptedAt) }}
              </dd>
              <dd
                v-if="deposit.actorName"
                class="text-xs text-muted"
              >
                {{ deposit.actorName }}
              </dd>
            </div>

            <div v-if="deposit.returnedAt">
              <dt class="text-xs text-muted">
                Возвращён
              </dt>
              <dd
                v-if="deposit.returnedAmount !== null"
                class="mt-1 text-sm font-medium text-highlighted"
              >
                {{ formatPrice(deposit.returnedAmount) }} ₽
              </dd>
              <dd class="mt-0.5 text-xs text-muted">
                {{ formatDateTime(deposit.returnedAt) }}
              </dd>
              <dd
                v-if="deposit.returnedByName"
                class="text-xs text-muted"
              >
                {{ deposit.returnedByName }}
              </dd>
            </div>
          </dl>

          <p
            v-if="deposit.comment"
            class="mt-3 border-t border-default pt-3 text-sm text-muted"
          >
            {{ deposit.comment }}
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <UButton
            v-if="canAccept"
            type="button"
            icon="i-lucide-shield"
            @click="isAcceptOpen = true"
          >
            Принять залог
          </UButton>
          <UButton
            v-else-if="depositLocked"
            type="button"
            color="neutral"
            variant="outline"
            @click="isReturnOpen = true"
          >
            Вернуть залог
          </UButton>
        </div>
      </div>
    </div>

    <ConfirmOperationModal
      v-model:open="askInProgress"
      :operation="inProgressOperation"
    >
      <UFormField
        label="Сумма залога"
        class="mb-4"
      >
        <UInputNumber
          v-model="acceptAmount"
          :min="1"
          size="md"
          class="w-full"
        />
      </UFormField>
    </ConfirmOperationModal>
    <ConfirmOperationModal
      v-model:open="askReturn"
      :operation="closeReturnOperation"
    >
      <UFormField
        label="Сумма возврата"
        class="mb-4"
      >
        <UInputNumber
          v-model="returnAmount"
          :min="1"
          size="md"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Комментарий"
        class="mb-4"
        description="Необязательно. Например, почему залог не вернули."
      >
        <UTextarea
          v-model="returnComment"
          :rows="3"
          class="w-full"
          placeholder="Клиент сломал оснастку"
        />
      </UFormField>
    </ConfirmOperationModal>
    <ConfirmOperationModal
      v-model:open="isAcceptOpen"
      :operation="acceptOperation"
    />
    <ConfirmOperationModal
      v-model:open="isReturnOpen"
      :operation="returnOperation"
    />
  </section>
</template>
