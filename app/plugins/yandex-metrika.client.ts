import { SCOPES } from '#shared/auth/scopes'
import { useAuth } from '~/common/auth/useAuth'

const METRIKA_ID = 114925342
const METRIKA_SRC = `https://mc.yandex.ru/metrika/tag.js?id=${METRIKA_ID}`

declare global {
  interface Window {
    ym?: ((id: number, action: string, ...args: unknown[]) => void) & {
      a?: unknown[][]
      l?: number
    }
  }
}

export default defineNuxtPlugin(() => {
  const auth = useAuth()

  if (auth.user && [SCOPES.ADMIN, SCOPES.EMPLOYEE].includes(auth.user.role)) {
    return
  }

  if (!import.meta.env.PROD) {
    return
  }

  for (const script of document.scripts) {
    if (script.src === METRIKA_SRC) {
      return
    }
  }

  const ym: NonNullable<Window['ym']> = window.ym || function (...args: unknown[]) {
    (ym.a = ym.a || []).push(args)
  }

  window.ym = ym
  ym.l = Date.now()

  const script = document.createElement('script')
  script.async = true
  script.src = METRIKA_SRC
  const firstScript = document.getElementsByTagName('script')[0]

  if (firstScript?.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript)
  } else {
    document.head.appendChild(script)
  }

  ym(METRIKA_ID, 'init', {
    ssr: true,
    webvisor: true,
    clickmap: true,
    ecommerce: 'dataLayer',
    referrer: document.referrer,
    url: location.href,
    accurateTrackBounce: true,
    trackLinks: true
  })

  const noscript = document.createElement('noscript')
  noscript.innerHTML = `<div><img src="https://mc.yandex.ru/watch/${METRIKA_ID}" style="position:absolute; left:-9999px;" alt="" /></div>`
  document.body.appendChild(noscript)
})
