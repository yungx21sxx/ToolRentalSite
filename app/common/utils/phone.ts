export function formatPhoneNumber(value: string | null | undefined) {
  const digits = (value ?? '').replace(/\D/g, '')

  if (!digits) {
    return ''
  }

  const normalizedDigits
    = digits.startsWith('8')
      ? `7${digits.slice(1)}`
      : digits.startsWith('7')
        ? digits
        : `7${digits}`

  const phoneDigits = normalizedDigits.slice(0, 11)
  const parts = phoneDigits.slice(1)
  let formatted = '+7'

  if (parts.length > 0) {
    formatted += ` (${parts.slice(0, 3)}`
  }
  if (parts.length >= 3) {
    formatted += `) ${parts.slice(3, 6)}`
  }
  if (parts.length >= 6) {
    formatted += `-${parts.slice(6, 8)}`
  }
  if (parts.length >= 8) {
    formatted += `-${parts.slice(8, 10)}`
  }

  return formatted
}
