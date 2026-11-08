import { useNotificationStore } from '../notifications/useNotifications'

interface ApiErrorPayload {
  statusCode: number
  statusMessage: string
  [key: string]: unknown
}

type ApiDebounceOptions
  = | number
    | {
      ms: number
      key?: string
    }

interface ApiAlertOptions {
  alerts?: boolean | { error?: boolean, success?: boolean }
  successMessege?: string
  errorMessage?: string
  debounce?: ApiDebounceOptions
}

type NuxtFetchOptions = NonNullable<Parameters<typeof $fetch>[1]>

export type ApiOptions = NuxtFetchOptions & ApiAlertOptions

export class ApiError extends Error {
  statusCode: number
  statusMessage: string
  data?: unknown

  constructor(payload: ApiErrorPayload) {
    super(payload.statusMessage)
    this.name = 'ApiError'
    this.statusCode = payload.statusCode
    this.statusMessage = payload.statusMessage
    this.data = payload.data
  }
}

interface DebouncedRequestEntry {
  timeoutId: ReturnType<typeof setTimeout>
  execute: () => Promise<unknown>
  pending: Array<{
    resolve: (value: unknown) => void
    reject: (reason?: unknown) => void
  }>
}

const debouncedRequests = new Map<string, DebouncedRequestEntry>()

function mergeHeaders(
  baseHeaders?: HeadersInit | null,
  overrideHeaders?: HeadersInit | null
): HeadersInit | undefined {
  if (!baseHeaders && !overrideHeaders) {
    return undefined
  }

  const headers = new Headers(baseHeaders ?? undefined)

  if (overrideHeaders) {
    new Headers(overrideHeaders).forEach((value, key) => {
      headers.set(key, value)
    })
  }

  return headers
}

function resolveRequestHeaders(inputHeaders?: NuxtFetchOptions['headers']) {
  if (!import.meta.server) {
    return inputHeaders
  }

  return mergeHeaders(useRequestHeaders(['cookie']), inputHeaders)
}

function getNotificationStore() {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    return useNotificationStore()
  } catch {
    return null
  }
}

function resolveErrorMessage(options: ApiAlertOptions, error: unknown) {
  if (options.errorMessage) {
    return options.errorMessage
  }

  const readMessage = (value: unknown) => {
    if (!value || typeof value !== 'object') {
      return null
    }

    const record = value as { statusMessage?: unknown, message?: unknown }
    const message
      = typeof record.statusMessage === 'string' && record.statusMessage.trim()
        ? record.statusMessage
        : typeof record.message === 'string' && record.message.trim()
          ? record.message
          : null

    return message
  }

  const payload
    = error && typeof error === 'object' ? (error as { data?: unknown }).data : undefined

  return readMessage(payload) ?? readMessage(error) ?? 'Не удалось выполнить операцию'
}

function resolveAlertFlags(alerts: ApiAlertOptions['alerts']) {
  if (typeof alerts === 'boolean') {
    return {
      error: alerts,
      success: alerts
    }
  }

  return {
    error: alerts?.error ?? false,
    success: alerts?.success ?? false
  }
}

function createApiError(error: unknown) {
  const payload
    = error && typeof error === 'object' ? (error as { data?: unknown }).data : undefined

  if (!payload || typeof payload !== 'object') {
    return null
  }

  const record = payload as { statusCode?: unknown, statusMessage?: unknown }

  if (typeof record.statusCode !== 'number' || typeof record.statusMessage !== 'string') {
    return null
  }

  return new ApiError(payload as ApiErrorPayload)
}

function resolveDebounceConfig(
  request: string,
  options: ApiOptions
): { key: string, ms: number } | null {
  if (!import.meta.client || options.debounce == null) {
    return null
  }

  const rawConfig
    = typeof options.debounce === 'number'
      ? {
          ms: options.debounce
        }
      : options.debounce

  if (!Number.isFinite(rawConfig.ms) || rawConfig.ms <= 0) {
    return null
  }

  const method
    = typeof options.method === 'string' && options.method.trim()
      ? options.method.trim().toUpperCase()
      : 'GET'
  const key
    = typeof rawConfig.key === 'string' && rawConfig.key.trim()
      ? rawConfig.key.trim()
      : `${method}:${request}`

  return {
    key,
    ms: rawConfig.ms
  }
}

function scheduleDebouncedRequest<T>(
  config: { key: string, ms: number },
  execute: () => Promise<T>
) {
  return new Promise<T>((resolve, reject) => {
    const existingEntry = debouncedRequests.get(config.key)
    const pending = {
      resolve: resolve as (value: unknown) => void,
      reject
    }

    if (existingEntry) {
      clearTimeout(existingEntry.timeoutId)
      existingEntry.execute = execute as () => Promise<unknown>
      existingEntry.pending.push(pending)
      existingEntry.timeoutId = setTimeout(async () => {
        const activeEntry = debouncedRequests.get(config.key)

        if (!activeEntry) {
          return
        }

        debouncedRequests.delete(config.key)

        try {
          const result = await activeEntry.execute()
          activeEntry.pending.forEach(({ resolve }) => resolve(result))
        } catch (error) {
          activeEntry.pending.forEach(({ reject }) => reject(error))
        }
      }, config.ms)

      return
    }

    debouncedRequests.set(config.key, {
      execute: execute as () => Promise<unknown>,
      pending: [pending],
      timeoutId: setTimeout(async () => {
        const activeEntry = debouncedRequests.get(config.key)

        if (!activeEntry) {
          return
        }

        debouncedRequests.delete(config.key)

        try {
          const result = await activeEntry.execute()
          activeEntry.pending.forEach(({ resolve }) => resolve(result))
        } catch (error) {
          activeEntry.pending.forEach(({ reject }) => reject(error))
        }
      }, config.ms)
    })
  })
}

export async function apiFetch<T>(request: string, options?: ApiOptions) {
  const {
    alerts,
    successMessege,
    errorMessage,
    debounce,
    headers: inputHeaders,
    ...fetchOptions
  } = options ?? {}
  const alertFlags = resolveAlertFlags(alerts)
  const debounceConfig = resolveDebounceConfig(request, {
    alerts,
    successMessege,
    errorMessage,
    debounce,
    headers: inputHeaders,
    ...fetchOptions
  })

  const executeRequest = async () => {
    try {
      const response = await $fetch<T>(request, {
        headers: resolveRequestHeaders(inputHeaders),
        ...fetchOptions
      })

      if (alertFlags.success && import.meta.client) {
        const notificationStore = getNotificationStore()
        notificationStore?.success(successMessege ?? 'Операция выполнена успешно')
      }

      return response
    } catch (error) {
      const apiError = createApiError(error)

      if (alertFlags.error && import.meta.client) {
        const notificationStore = getNotificationStore()
        notificationStore?.error(
          resolveErrorMessage({ alerts, successMessege, errorMessage }, apiError ?? error)
        )
      }

      throw apiError ?? error
    }
  }

  if (debounceConfig) {
    return scheduleDebouncedRequest(debounceConfig, executeRequest)
  }

  return executeRequest()
}
