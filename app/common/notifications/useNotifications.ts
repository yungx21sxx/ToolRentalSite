export type NotificationType = 'success' | 'error' | 'info' | 'warning'

export interface NotificationInput {
  title: string
  message?: string
  type?: NotificationType
  timeout?: number
}

function resolveToastColor(type: NotificationType) {
  switch (type) {
    case 'success':
      return 'success'
    case 'error':
      return 'error'
    case 'warning':
      return 'warning'
    case 'info':
    default:
      return 'info'
  }
}

function normalizeTitle(title?: string) {
  return title?.trim() || undefined
}

export function useNotificationStore() {
  const toast = useToast()

  const push = (input: NotificationInput) => {
    const type = input.type ?? 'info'
    const item = toast.add({
      title: normalizeTitle(input.title),
      description: input.message,
      color: resolveToastColor(type),
      duration: input.timeout ?? (type === 'error' ? 5000 : 3200)
    })

    return item.id
  }

  return {
    push,
    success(title: string, message?: string) {
      return push({
        title,
        message,
        type: 'success'
      })
    },
    error(title: string, message?: string) {
      return push({
        title,
        message,
        type: 'error'
      })
    },
    info(title: string, message?: string) {
      return push({
        title,
        message,
        type: 'info'
      })
    },
    warning(title: string, message?: string) {
      return push({
        title,
        message,
        type: 'warning'
      })
    },
    close(id?: string | number) {
      if (id !== undefined) {
        toast.remove(id)
        return
      }

      toast.clear()
    },
    clear() {
      toast.clear()
    }
  }
}
