const priceFormatter = new Intl.NumberFormat('ru-RU')

export function formatPrice(value: number | null | undefined) {
  return priceFormatter.format(value ?? 0)
}
