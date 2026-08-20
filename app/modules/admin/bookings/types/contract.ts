export interface BookingContractDocumentItem {
  productId: string
  productName: string
  inventoryNumber: string
  quantity: number
  estimatedValue: number | null
  deposit: number
  rentalDays: number
  dailyPrice: number
  totalPrice: number
}

export interface BookingContractDocumentParty {
  fullName: string
  phone: string
  passportSeries: string
  passportNumber: string
  passportIssuedBy: string
  passportIssuedAt: string
  address: string
}

export interface BookingContractDocumentData {
  bookingId: string
  contractNumber: string
  createdAtLabel: string
  transferAddress: string
  renter: BookingContractDocumentParty
  items: BookingContractDocumentItem[]
  rentalDays: number
  totalCost: number
  totalDeposit: number
}
