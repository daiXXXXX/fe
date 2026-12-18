import { api } from './client'
import { readSSE } from './sse'

type Run = { run_id: string; session_id: string }
type Chunk = { attempt: number; text: string }

export async function startRun(input: { prompt: string; session_id?: string }) {
  const { data } = await api.post<Run>('/agent/runs', input)
  if (!data.run_id || !data.session_id) throw new Error('对话响应无效')
  return data
}

export async function streamRun(runId: string, signal: AbortSignal, onText: (text: string) => void) {
  const events = readSSE('/agent/streams/' + encodeURIComponent(runId), signal)
  let attempt = 0
  let text = ''

  for await (const { event, data } of events) {
    switch (event) {
      case 'chunk': {
        const chunk: Chunk = JSON.parse(data)
        // 重连时服务端从头回放，Worker 重试时切换到新一轮的文本。
        text = attempt === chunk.attempt ? text + chunk.text : chunk.text
        attempt = chunk.attempt
        onText(text)
        break
      }
      case 'done': {
        const { result } = JSON.parse(data)
        if (typeof result !== 'string') throw new Error('回答格式无效')
        return result
      }
      case 'failed':
        return null
    }
  }

  throw new Error('回答连接中断')
}
