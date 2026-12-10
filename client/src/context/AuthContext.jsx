import { createContext, useState, useContext, useCallback, useMemo } from 'react'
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

  const value = useMemo(
    () => ({ user, token, login, logout, refreshUser }),
    [user, token, login, logout, refreshUser]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
