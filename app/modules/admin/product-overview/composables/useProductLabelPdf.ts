import type { ProductLabelDocumentData, ProductLabelInput } from '../product-label'

import { nextTick, ref } from 'vue'

import { useNotificationStore } from '~/common/notifications/useNotifications'
import productLabelDocumentCss from '../assets/product-label-document.css?inline'
import { createProductQrDataUrl } from '../product-label'

function prepareClonedDocument(clonedDocument: Document) {
  for (const styleNode of clonedDocument.querySelectorAll('style, link[rel="stylesheet"]')) {
    styleNode.remove()
  }

  const style = clonedDocument.createElement('style')
  style.textContent = `
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
    }

    ${productLabelDocumentCss}
  `

  clonedDocument.head.append(style)
}

export function useProductLabelPdf() {
  const notifications = useNotificationStore()
  const labelRootRef = ref<HTMLElement | null>(null)
  const activeLabel = ref<ProductLabelDocumentData | null>(null)
  const printing = ref(false)

  async function printProductLabel(input: ProductLabelInput) {
    if (printing.value) {
      return
    }

    printing.value = true

    try {
      const qrDataUrl = await createProductQrDataUrl(input.productId)

      activeLabel.value = {
        name: input.name,
        sku: input.sku,
        inventoryNumber: input.inventoryNumber,
        qrDataUrl
      }

      await nextTick()

      if (!labelRootRef.value) {
        throw new Error('HTML-шаблон этикетки не был подготовлен.')
      }

      const html2pdfModule = await import('html2pdf.js')
      const html2pdf = html2pdfModule.default as () => {
        set: (options: Record<string, unknown>) => {
          from: (element: HTMLElement) => {
            save: () => Promise<void>
          }
        }
      }

      await html2pdf()
        .set({
          margin: 0,
          filename: `qr-tovar-${input.productId.slice(0, 8)}.pdf`,
          image: { type: 'png', quality: 1 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            onclone: (clonedDocument: Document) => {
              prepareClonedDocument(clonedDocument)
            }
          },
          jsPDF: {
            unit: 'mm',
            format: 'a4',
            orientation: 'portrait'
          },
          pagebreak: {
            mode: ['css', 'legacy']
          }
        })
        .from(labelRootRef.value)
        .save()
    } catch (error) {
      notifications.error(
        'Не удалось сформировать QR',
        error instanceof Error ? error.message : 'Попробуйте еще раз.'
      )
    } finally {
      printing.value = false
    }
  }

  return {
    labelRootRef,
    activeLabel,
    printing,
    printProductLabel
  }
}
