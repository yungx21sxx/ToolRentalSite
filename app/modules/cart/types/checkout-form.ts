import type { DeliveryQuote } from '#shared/types/delivery-quote'

export interface CheckoutCustomerFormState {
  deliveryQuote: DeliveryQuote | null
  name: string
  surname: string
  email: string
  phone: string
  comment: string
  agreeToPolicies: boolean
}
