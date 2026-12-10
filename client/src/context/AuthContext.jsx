import { createContext, useState, useContext, useCallback, useMemo, useEffect } from 'react'
import api from '../lib/api'

const AuthContext = createContext(null)

const readStoredUser = () => {
  try {
    const savedUser = localStorage.getItem('webora_user')
    return savedUser ? JSON.parse(savedUser) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [token, setToken] = useState(() => localStorage.getItem('webora_token'))

  const login = useCallback((userData, userToken) => {
    // A local editor draft belongs to whoever made it; never show it to another account.
    const previous = readStoredUser()
    if (!previous || String(previous.id || previous._id) !== String(userData.id || userData._id)) {
      localStorage.removeItem('webora_draft')
    }
    setUser(userData)
    setToken(userToken)
    localStorage.setItem('webora_user', JSON.stringify(userData))
    localStorage.setItem('webora_token', userToken)
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('webora_user')
    localStorage.removeItem('webora_token')
    localStorage.removeItem('webora_draft')
  }, [])

  // Merges fresh fields (name, credits...) into the stored user.
  const updateUser = useCallback((patch) => {
    setUser((prev) => {
      const next = { ...prev, ...patch }
      localStorage.setItem('webora_user', JSON.stringify(next))
      return next
    })
  }, [])

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('webora_token')) return

    try {
      const { data } = await api.get('/auth/me')
      setUser(data)
      localStorage.setItem('webora_user', JSON.stringify(data))
    } catch (error) {
      // An expired or invalid token means the session is over.
      if (error.response?.status === 401 || error.response?.status === 404) {
        logout()
      } else {
        console.error('Failed to refresh user:', error)
      }
    }
  }, [logout])

  // Sync the balance and profile once per page load, and whenever the tab regains focus
  // (e.g. after paying in another tab).
  useEffect(() => {
    queueMicrotask(refreshUser)
    const onFocus = () => document.visibilityState === 'visible' && refreshUser()
    document.addEventListener('visibilitychange', onFocus)
    return () => document.removeEventListener('visibilitychange', onFocus)
  }, [refreshUser])

  const value = useMemo(
    () => ({ user, token, login, logout, refreshUser, updateUser }),
    [user, token, login, logout, refreshUser, updateUser]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
