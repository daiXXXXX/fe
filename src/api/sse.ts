import { EventSourceParserStream } from 'eventsource-parser/stream'
import { api } from './client'

type ByteStream = ReadableStream<Uint8Array<ArrayBuffer>>

// 通过现有客户端携带登录凭据。调用方退出循环或取消请求时释放连接。
export async function* readSSE(url: string, signal: AbortSignal) {
  const { data, headers } = await api.get<ByteStream>(url, {
    adapter: 'fetch',
    responseType: 'stream',
    headers: { Accept: 'text/event-stream' },
    timeout: 0,
    signal,
  })

  const contentType = String(headers['content-type']).split(';')[0].trim().toLowerCase()
  if (contentType !== 'text/event-stream') {
    await data.cancel()
    throw new Error('响应不是 SSE 事件流')
  }

  const reader = data
    .pipeThrough(new TextDecoderStream(), { signal })
    .pipeThrough(new EventSourceParserStream())
    .getReader()

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return
      yield value
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
}
