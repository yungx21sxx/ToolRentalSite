export const SITE_URL = 'https://duck-prokat.ru'
export const SITE_NAME = 'DuckПрокат'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.webp`
export const CONTACT_PHONE = '+7 (989) 200-51-53'
export const CONTACT_PHONE_URI = '+79892005153'
export const CONTACT_ADDRESS = 'Краснодарский край, Динской район, станица Новотитаровская, Широкая улица, 23/1А'
export const BUSINESS_HOURS = 'Ежедневно с 09:00 до 18:00'

export function withSiteUrl(path: string) {
  if (!path) {
    return SITE_URL
  }

  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }

  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}
