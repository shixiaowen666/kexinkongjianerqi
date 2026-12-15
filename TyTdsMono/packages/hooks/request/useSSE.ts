import { ref, type Ref } from 'vue'

interface SSECallbacks {
  onMessage?: (data: string) => void
  onClose?: () => void
  onError?: (err: Error) => void
}

interface SSETask {
  close: () => void
}

type SSEApi = (data: any, callbacks: SSECallbacks) => SSETask

export function useSSE() {
  const loading: Ref<boolean> = ref(false)

  let currentTask: SSETask | null = null

  const start = (api: SSEApi, data: any, callbacks: SSECallbacks = {}) => {
    loading.value = true

    currentTask = api(data, {
      ...callbacks,

      onClose() {
        loading.value = false
        callbacks.onClose?.()
      },

      onError(err: Error) {
        loading.value = false
        callbacks.onError?.(err)
      }
    })
  }

  const stop = () => {
    currentTask?.close()
    currentTask = null
    loading.value = false
  }

  return {
    loading,
    start,
    stop
  }
}
