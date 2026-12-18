import { api } from './client'

type Credentials = { username: string; password: string }
type LoginResponse = { access_token: string; expires_in: number }

export async function login(credentials: Credentials) {
  const { data } = await api.post<LoginResponse>('/auth/login', credentials)
  if (!data.access_token || !(data.expires_in > 0)) throw new Error('登录响应无效')
  return { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 }
}
