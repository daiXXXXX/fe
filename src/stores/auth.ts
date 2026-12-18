import { create } from 'zustand'

const storageKey = 'daix.auth'

type Session = { token: string; expiresAt: number }

function loadSession(): Session | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null')
    if (typeof value?.token === 'string' && value.token && Number.isFinite(value.expiresAt) && value.expiresAt > Date.now()) {
      return value
    }
  } catch {
    // 浏览器禁用存储时，登录态仅保留在内存中。
  }
  return null
}

type AuthStore = {
  session: Session | null
  setSession: (session: Session | null) => void
}

export const useAuth = create<AuthStore>((set) => ({
  session: loadSession(),
  setSession(session) {
    set({ session })
    try {
      if (session) sessionStorage.setItem(storageKey, JSON.stringify(session))
      else sessionStorage.removeItem(storageKey)
    } catch {
      // 存储不可用时仍然允许本次登录和退出。
    }
  },
}))
