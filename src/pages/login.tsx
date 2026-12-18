import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { ArrowRight, CircleAlert, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { login } from '@/api/auth'
import { Mark } from '@/components/mark'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/stores/auth'

function loginError(error: Error) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) return '用户名或密码有误，请重新输入。'
    if (error.response?.status === 400) return '请检查用户名和密码的格式。'
  }
  return '暂时无法连接登录服务，请稍后重试。'
}

export function LoginPage() {
  const [visible, setVisible] = useState(false)
  const setSession = useAuth(state => state.setSession)
  const mutation = useMutation({ mutationFn: login, onSuccess: setSession, gcTime: 0 })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return
    const fields = new FormData(event.currentTarget)
    mutation.mutate({
      username: String(fields.get('username')).trim(),
      password: String(fields.get('password')),
    })
  }

  const invalid = axios.isAxiosError(mutation.error) && mutation.error.response?.status === 401

  return (
    <main className="login-surface grid min-h-dvh place-items-center px-5 py-12">
      <section className="w-full max-w-[390px] rounded-[26px] border border-white bg-white/95 px-7 py-10 shadow-panel sm:px-10">
        <div className="mb-8 flex flex-col items-center gap-5">
          <Mark className="text-[56px]" />
          <h1 className="text-[26px] font-semibold tracking-tight">登录 Daix</h1>
        </div>
        <form className="space-y-5" onSubmit={submit} onChange={() => mutation.isError && mutation.reset()}>
          <div className="space-y-2">
            <label className="block text-sm font-medium" htmlFor="username">用户名</label>
            <Input
              id="username" name="username" autoComplete="username" autoCapitalize="none"
              placeholder="输入用户名" pattern=".*\S.*" title="请输入用户名"
              spellCheck={false} aria-invalid={invalid} required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium" htmlFor="password">密码</label>
            <div className="relative">
              <Input
                id="password" name="password" type={visible ? 'text' : 'password'}
                placeholder="输入密码" autoComplete="current-password" className="pr-12"
                aria-invalid={invalid} required
              />
              <Button
                className="absolute top-0.5 right-0.5 hover:bg-transparent"
                variant="ghost" size="icon" aria-label={visible ? '隐藏密码' : '显示密码'}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </Button>
            </div>
          </div>
          {mutation.error && (
            <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
              <CircleAlert className="mt-0.5 shrink-0" size={16} />
              {loginError(mutation.error)}
            </p>
          )}
          <Button type="submit" disabled={mutation.isPending} className="mt-2 h-12 w-full text-base">
            {mutation.isPending
              ? <><LoaderCircle size={18} className="animate-spin" />登录中…</>
              : <>登录 <ArrowRight size={18} /></>}
          </Button>
        </form>
      </section>
    </main>
  )
}
