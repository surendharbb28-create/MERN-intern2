import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { loginRequest, logoutRequest, registerRequest } from '@/services/authService'

const STORAGE_KEY = 'pulseworks_user'
const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
    if (stored && typeof stored === 'object' && 'token' in stored) {
      const { token, ...user } = stored
      void token
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
      return user
    }
    return stored
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [sessionExpired, setSessionExpired] = useState(false)

  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null)
      setSessionExpired(true)
      window.dispatchEvent(new Event('pulseworks:notifications-reset'))
    }
    window.addEventListener('pulseworks:session-expired', handleSessionExpired)
    return () => window.removeEventListener('pulseworks:session-expired', handleSessionExpired)
  }, [])

  const persist = useCallback((next) => {
    if (next && typeof next === 'object' && 'token' in next) {
      const { token, ...safeUser } = next
      void token
      next = safeUser
    }
    setUser(next)
    setSessionExpired(false)
    if (next) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    else {
      window.localStorage.removeItem(STORAGE_KEY)
      window.dispatchEvent(new Event('pulseworks:notifications-reset'))
    }
  }, [])

  const login = useCallback(
    async (email, password) => persist(await loginRequest(email, password)),
    [persist],
  )
  const register = useCallback(
    async (values) => {
      const result = await registerRequest(values)
      if (result.pendingApproval) return result
      persist(result.data)
      return result
    },
    [persist],
  )
  const logout = useCallback(async () => {
    try {
      await logoutRequest()
    } finally {
      persist(null)
    }
  }, [persist])
  const updateStoredUser = useCallback(
    (next) => persist(next),
    [persist],
  )

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), sessionExpired, login, register, logout, updateStoredUser }),
    [user, sessionExpired, login, register, logout, updateStoredUser],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
