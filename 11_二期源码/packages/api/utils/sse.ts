/**
 * SSE 流式请求工具
 * 基于 fetch + ReadableStream 实现
 */
import { getToken } from './auth'

const SSE_DONE_MARK = '[DONE]'

interface SSECallbacks {
  onMessage?: (data: Record<string, any>) => void
  onClose?: () => void
  onError?: (err: any) => void
}

interface SSETask {
  abort: () => void
}

function buildRequestUrl(url: string): string {
  const baseUrl = (import.meta.env.VITE_APP_BASE_API || '').replace(/\/$/, '')
  const path = String(url || '').replace(/^\//, '')
  return `${baseUrl}/${path}`
}

function parseSseDataLine(line: string): string | null {
  const trimmed = line.trim()
  if (!trimmed || trimmed.startsWith(':')) return null
  if (!trimmed.startsWith('data:')) return null
  return trimmed.slice(5).trimStart()
}

async function readSseStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  onMessage?: (data: Record<string, any>) => void
): Promise<void> {
  const decoder = new TextDecoder('utf-8', { stream: true })
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()

    if (value) {
      buffer += decoder.decode(value, { stream: true })
    }

    const lines = buffer.split(/\r?\n/)

    if (done) {
      for (const line of lines) {
        const payload = parseSseDataLine(line)
        if (payload && payload !== SSE_DONE_MARK) {
          try {
            onMessage?.(JSON.parse(payload))
          } catch {
            // ignore
          }
        }
      }
      return
    }

    buffer = lines.pop() ?? ''
    for (const line of lines) {
      const payload = parseSseDataLine(line)
      if (payload && payload !== SSE_DONE_MARK) {
        try {
          onMessage?.(JSON.parse(payload))
        } catch {
          // ignore
        }
      }
    }
  }
}

/**
 * SSE 流式请求
 * @param url 接口路径
 * @param data 请求体
 * @param callbacks 回调函数
 * @returns SSETask（可调用 abort 中断）
 */
export function requestSSE(url: string, data: any, callbacks: SSECallbacks = {}): SSETask {
  const abortController = new AbortController()
  const { signal } = abortController

  ;(async () => {
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined

    try {
      const response = await fetch(buildRequestUrl(url), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json;charset=UTF-8',
          Authorization: `Bearer ${getToken()}`,
          Accept: 'text/event-stream',
          'Cache-Control': 'no-cache'
        },
        body: JSON.stringify(data),
        signal
      })

      if (!response.ok) {
        throw new Error(`请求失败 ${response.status}`)
      }

      if (!response.body) {
        throw new Error('当前浏览器不支持流式读取')
      }

      reader = response.body.getReader()
      await readSseStream(reader, callbacks.onMessage)
      callbacks.onClose?.()
    } catch (error: any) {
      if (signal.aborted || error?.name === 'AbortError') return
      callbacks.onError?.(error)
    } finally {
      reader?.releaseLock?.()
    }
  })()

  return {
    abort: () => abortController.abort()
  }
}
