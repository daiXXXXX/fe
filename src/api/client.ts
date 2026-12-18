import axios from 'axios'
import { useAuth } from '@/stores/auth'

export const api = axios.create({ baseURL: '/api', timeout: 15000 })

api.interceptors.request.use(config => {
  const { session, setSession } = useAuth.getState()
  if (config.url === '/auth/login' || !session) return config
  if (session.expiresAt <= Date.now()) {
    setSession(null)
    throw new axios.CanceledError('登录已过期')
  }
  config.headers.Authorization = 'Bearer ' + session.token
  return config
})

api.interceptors.response.use(response => response, error => {
  const { session, setSession } = useAuth.getState()
  if (axios.isAxiosError(error) && error.response?.status === 401 && session &&
      error.config?.headers.Authorization === 'Bearer ' + session.token) {
    setSession(null)
  }
  return Promise.reject(error)
})
