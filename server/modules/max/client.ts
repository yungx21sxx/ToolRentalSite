import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tls from 'node:tls'
import { Agent, fetch as undiciFetch } from 'undici'

const MAX_API_BASE = 'https://platform-api2.max.ru'

let maxAgent: Agent | null = null

function resolveCaPath() {
  const fromEnv = process.env.MAX_ROOT_CA_PATH?.trim()

  if (fromEnv) {
    return fromEnv
  }

  return resolve(process.cwd(), 'server/certs/russian_trusted_root_ca_pem.crt')
}

function getMaxAgent() {
  if (maxAgent) {
    return maxAgent
  }

  const caPath = resolveCaPath()

  if (!existsSync(caPath)) {
    console.warn(`[max] CA file not found at ${caPath}. MAX TLS may fail.`)
    maxAgent = new Agent()
    return maxAgent
  }

  maxAgent = new Agent({
    connect: {
      ca: [...tls.rootCertificates, readFileSync(caPath, 'utf8')]
    }
  })

  return maxAgent
}

export async function maxFetch(path: string, init: {
  method?: string
  body?: string
  headers?: Record<string, string>
}) {
  const url = path.startsWith('http') ? path : `${MAX_API_BASE}${path}`

  return undiciFetch(url, {
    method: init.method ?? 'GET',
    headers: init.headers,
    body: init.body,
    dispatcher: getMaxAgent()
  })
}
