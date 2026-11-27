import type { useAdminBookingFormStore } from '../stores/booking-form'
import type {
  AdminBookingFormState,
  AdminBookingFormSubmitEvent
} from '../types/form'

import { computed, ref } from 'vue'

import { createError, navigateTo } from '#app'

import { ApiError } from '~/common/api/client'
import { fetchAdminBookingForm } from '../api/booking-crud.api'
import { useCreateBooking } from './useCreateBooking'
import { useUpdateBooking } from './useUpdateBooking'

interface UseBookingFormOptions {
  bookingFormStore: ReturnType<typeof useAdminBookingFormStore>
  isEditMode: () => boolean
  bookingId: () => string | undefined
  returnDepositOnClose: () => boolean
  depositCommentOnClose: () => string | null | undefined
}

export function useBookingForm({
  bookingFormStore,
  isEditMode,
  bookingId,
  returnDepositOnClose,
  depositCommentOnClose
}: UseBookingFormOptions) {
  const createBooking = useCreateBooking()
  const updateBooking = useUpdateBooking()

  const isLoading = ref(false)
  const isInitialized = ref(false)
  const submitError = ref('')

  const isSubmitting = computed(() => createBooking.isLoading.value || updateBooking.isLoading.value)

  async function initializeForm() {
    isLoading.value = true
    isInitialized.value = false
    submitError.value = ''

    try {
      bookingFormStore.clear()

      const response = await fetchAdminBookingForm(
        isEditMode() ? bookingId() : undefined
      )

      bookingFormStore.initialize(response)
      isInitialized.value = true
    } catch (error) {
      if (error instanceof ApiError) {
        throw createError({
          statusCode: error.statusCode,
          statusMessage: error.statusMessage
        })
      }

      throw error
    } finally {
      isLoading.value = false
    }
  }

  async function submit(event: AdminBookingFormSubmitEvent<AdminBookingFormState>) {
    submitError.value = ''

    try {
      if (isEditMode()) {
        const currentBookingId = bookingId()

        if (!currentBookingId) {
          throw new Error('Booking ID is required in edit mode.')
        }

        const payload = bookingFormStore.buildUpdatePayload(
          currentBookingId,
          returnDepositOnClose(),
          depositCommentOnClose()
        )

        await updateBooking.execute(payload)
        await navigateTo('/admin/bookings')
        return
      }

      const payload = bookingFormStore.buildCreatePayload()
      const response = await createBooking.execute(payload)

      if (response?.id) {
        await navigateTo('/admin/bookings')
      }
    } catch (error) {
      submitError.value = error instanceof ApiError
        ? error.statusMessage
        : 'Не удалось сохранить бронь'
    } finally {
      event.preventDefault()
    }
  }

  return {
    isLoading,
    isInitialized,
    submitError,
    isSubmitting,
    initializeForm,
    submit
  }
}
