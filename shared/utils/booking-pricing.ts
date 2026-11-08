export function normalizeBookingMoney(value: number | null | undefined) {
  if (!Number.isFinite(value) || value === null || value === undefined) {
    return 0
  }

  return Math.max(0, Math.round(value))
}

export function normalizeBookingSalePercent(value: number | null | undefined) {
  if (!Number.isFinite(value) || value === null || value === undefined) {
    return 0
  }

  return Math.max(0, Math.round(value))
}

export function calculateBookingSaleDiscountValue(
  totalCost: number,
  saleAmount: number
) {
  const normalizedTotalCost = normalizeBookingMoney(totalCost)
  const normalizedSaleAmount = normalizeBookingSalePercent(saleAmount)

  return Math.round(normalizedTotalCost * (normalizedSaleAmount / 100))
}

export function calculateBookingSaleTotalCost(
  totalCost: number,
  saleAmount: number
) {
  const normalizedTotalCost = normalizeBookingMoney(totalCost)
  const discountValue = calculateBookingSaleDiscountValue(normalizedTotalCost, saleAmount)

  return Math.max(0, normalizedTotalCost - discountValue)
}

export function payableFromDiscountAmount(totalCost: number, discountAmount: number) {
  const total = normalizeBookingMoney(totalCost)
  const discount = Math.min(normalizeBookingMoney(discountAmount), total)

  return total - discount
}

export function salePercentFromDiscountAmount(totalCost: number, discountAmount: number) {
  const total = normalizeBookingMoney(totalCost)
  const discount = Math.min(normalizeBookingMoney(discountAmount), total)

  if (total <= 0) {
    return 0
  }

  return Math.min(100, Math.round((discount / total) * 100))
}
