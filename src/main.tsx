import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LoginPage } from '@/pages/login'
import { ChatPage } from '@/pages/chat'
import { useAuth } from '@/stores/auth'
import '@fontsource-variable/inter'
import './index.css'

const queryClient = new QueryClient()

function App() {
  const { session, setSession } = useAuth()
  useEffect(() => {
    if (!session) {
      queryClient.clear()
      return
    }
    const timer = window.setTimeout(() => setSession(null), session.expiresAt - Date.now())
    return () => window.clearTimeout(timer)
  }, [session, setSession])

  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/" element={session ? <ChatPage /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
