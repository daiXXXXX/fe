import { useCallback, useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { startRun, streamRun } from '@/api/chat'

type Turn = {
  id: string
  prompt: string
  reply: string
  status: 'streaming' | 'completed' | 'failed' | 'disconnected'
}

function sendError(error: Error) {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined
  if (status === 404) return '对话已失效，请开启新对话。'
  if (status === 409) return '上一条消息仍在处理，请稍后重试。'
  return '消息发送失败，请检查连接后重试。'
}

export function useChat() {
  const [turns, setTurns] = useState<Turn[]>([])
  const [sessionId, setSessionId] = useState<string>()
  const last = turns.at(-1)
  const activeId = last?.status === 'streaming' ? last.id : undefined

  const send = useMutation({
    mutationFn: (prompt: string) => startRun({ prompt, session_id: sessionId }),
    onSuccess(run, prompt) {
      setSessionId(run.session_id)
      setTurns(current => [...current, { id: run.run_id, prompt, reply: '', status: 'streaming' }])
    },
    retry: false,
  })

  const updateTurn = useCallback((id: string, changes: Partial<Pick<Turn, 'reply' | 'status'>>) => {
    setTurns(current => current.map(turn => turn.id === id ? { ...turn, ...changes } : turn))
  }, [])

  useEffect(() => {
    if (!activeId) return
    const controller = new AbortController()
    const { signal } = controller

    async function subscribe(id: string) {
      try {
        const result = await streamRun(id, signal, reply => {
          if (!signal.aborted) updateTurn(id, { reply })
        })
        if (signal.aborted) return
        updateTurn(id, result ? { reply: result, status: 'completed' } : { status: 'failed' })
      } catch (error) {
        if (signal.aborted) return
        const expired = axios.isAxiosError(error) && error.response?.status === 404
        updateTurn(id, { status: expired ? 'failed' : 'disconnected' })
      }
    }

    void subscribe(activeId)
    return () => controller.abort()
  }, [activeId, updateTurn])

  function reconnect() {
    if (last?.status === 'disconnected') updateTurn(last.id, { status: 'streaming' })
  }

  return {
    turns,
    busy: send.isPending || !!activeId || last?.status === 'disconnected',
    sending: send.isPending,
    error: send.error && sendError(send.error),
    clearError: send.reset,
    send: send.mutate,
    reconnect,
  }
}
