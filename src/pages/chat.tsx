import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { ArrowUp, CircleAlert, LogOut, SquarePen } from 'lucide-react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getRun, startRun } from '@/api/chat'
import { Mark } from '@/components/mark'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/auth'

type Turn = { id: string; prompt: string; reply?: string; failed?: boolean }

export function ChatPage() {
  const [conversation, setConversation] = useState(0)
  const setSession = useAuth(state => state.setSession)

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between px-4 py-3 sm:px-8 sm:py-4">
        <div className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
          <Mark className="text-[30px]" /> Daix
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" onClick={() => setConversation(value => value + 1)}>
            <SquarePen size={17} /> 新对话
          </Button>
          <Button variant="ghost" size="icon" aria-label="退出登录" title="退出登录" onClick={() => setSession(null)}>
            <LogOut size={18} />
          </Button>
        </div>
      </header>
      <Conversation key={conversation} />
    </div>
  )
}

function Conversation() {
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [sessionId, setSessionId] = useState<string>()
  const input = useRef<HTMLTextAreaElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const last = turns.at(-1)
  const pending = last && last.reply === undefined && !last.failed ? last : undefined

  const send = useMutation({
    mutationFn: startRun,
    onSuccess(run, { prompt }) {
      setSessionId(run.session_id)
      setTurns(current => [...current, { id: run.workflow_id, prompt }])
      setDraft('')
    },
    retry: false,
  })

  const result = useQuery({
    queryKey: ['run', pending?.id],
    queryFn: ({ signal }) => getRun(pending!.id, signal),
    enabled: !!pending,
    refetchInterval: query => {
      if (query.state.status === 'error') return false
      return query.state.data?.status === 'running' ? 1200 : false
    },
    retry: 1,
    gcTime: 0,
  })

  useEffect(() => {
    const data = result.data
    if (!pending || !data || data.status === 'running') return
    const reply = data.status === 'completed' ? data.result : undefined
    setTurns(current => current.map(turn =>
      turn.id === pending.id ? { ...turn, reply, failed: !reply } : turn,
    ))
  }, [pending, result.data])

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [turns, result.isError])

  const busy = send.isPending || !!pending
  const empty = turns.length === 0
  const sendStatus = axios.isAxiosError(send.error) ? send.error.response?.status : undefined

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const prompt = draft.trim()
    if (!prompt || busy) return
    send.mutate({ prompt, session_id: sessionId })
    input.current?.focus()
  }

  return (
    <main className={cn('flex min-h-0 flex-1 flex-col', empty && 'justify-center overflow-y-auto pb-[10dvh]')}>
      {empty ? (
        <div className="mb-8 flex flex-col items-center gap-6 px-4 text-center">
          <Mark className="text-[64px]" />
          <h1 className="text-[26px] font-semibold tracking-tight sm:text-[32px]">今天想写点什么？</h1>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-4" role="log" aria-label="对话消息">
          <div className="mx-auto max-w-[740px] space-y-10 pt-6 pb-5">
            {turns.map(turn => (
              <article key={turn.id} className="space-y-6">
                <p className="ml-auto w-fit max-w-[88%] rounded-[20px] rounded-br-md bg-muted px-4 py-3 leading-7 whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {turn.prompt}
                </p>
                <div className="flex items-start gap-3 sm:gap-4">
                  <Mark className="mt-1 text-[26px]" />
                  <div className="min-w-0 flex-1">
                    {turn.failed ? (
                      <p role="alert" className="text-destructive">这次没有收到回答，请重新提问。</p>
                    ) : turn.reply !== undefined ? (
                      <div className="markdown">
                        <Markdown remarkPlugins={[remarkGfm]} components={{ img: () => null }}>{turn.reply}</Markdown>
                      </div>
                    ) : result.isError ? (
                      <div role="alert" className="flex flex-wrap items-center gap-1 text-sm">
                        暂时无法获取回答。
                        <Button variant="ghost" className="text-primary" disabled={result.isFetching} onClick={() => result.refetch()}>
                          重新查询
                        </Button>
                      </div>
                    ) : (
                      <p className="text-muted-foreground motion-safe:animate-pulse">思考中…</p>
                    )}
                  </div>
                </div>
              </article>
            ))}
            <div ref={bottom} />
          </div>
        </div>
      )}
      <div className="shrink-0 px-4 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <form onSubmit={submit} className="composer mx-auto max-w-[740px] rounded-3xl border border-input bg-white p-3 shadow-panel">
          <label className="sr-only" htmlFor="message">发送给 Daix 的消息</label>
          <textarea
            id="message" rows={2} ref={input} value={draft} readOnly={send.isPending}
            className="block max-h-48 min-h-16 w-full resize-none px-2 pt-1 text-base leading-6 outline-none placeholder:text-slate-400"
            placeholder="问问 Daix，或粘贴一段代码…"
            onChange={event => {
              setDraft(event.target.value)
              if (send.isError) send.reset()
            }}
            onKeyDown={event => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }}
          />
          <div className="flex items-center justify-between gap-2 pl-2">
            <span className="text-xs text-muted-foreground">Enter 发送 · Shift + Enter 换行</span>
            <Button type="submit" size="icon" aria-label="发送消息" disabled={busy || !draft.trim()} className="rounded-full">
              <ArrowUp size={21} />
            </Button>
          </div>
        </form>
        {send.isError && (
          <div role="alert" className="mx-auto mt-3 flex max-w-[740px] items-center gap-2 text-sm text-destructive">
            <CircleAlert size={16} />
            {sendStatus === 404 ? '对话已失效，请开启新对话。'
              : sendStatus === 409 ? '上一条消息仍在处理，请稍后重试。'
              : '消息发送失败，请检查连接后重试。'}
          </div>
        )}
      </div>
    </main>
  )
}
