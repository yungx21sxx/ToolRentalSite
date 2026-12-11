import { SITE_URL } from '#shared/config/seo'


export interface ProductLabelInput {
  productId: string
  name: string
  sku: string | null
  inventoryNumber: string | null
}

export interface ProductLabelDocumentData {
  name: string
  sku: string | null
  inventoryNumber: string | null
  qrDataUrl: string
}

export function getProductAdminUrl(productId: string) {
  return `${SITE_URL}/admin/product/${productId}`
}

export async function createProductQrDataUrl(productId: string) {
  const qrcode = await import('qrcode')

  return qrcode.toDataURL(getProductAdminUrl(productId), {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 512,
    color: {
      dark: '#111111',
      light: '#ffffff'
    }
  })
}
