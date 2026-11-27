export interface BookingDepositItem {
  productId: string
  productName: string
  quantity: number
  amount: number
}

export interface BookingDeposit {
  id: string
  acceptedAmount: number
  returnedAmount: number | null
  acceptedAt: string
  returnedAt: string | null
  comment: string | null
  actorName: string | null
  returnedByName: string | null
  items: BookingDepositItem[]
}

export interface BookingDepositResponse {
  deposit: BookingDeposit | null
}
