import React, { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

// TODO: Before production, move the token to an httpOnly cookie.
const TOKEN_KEY = 'tabletap_admin_token'
const USER_KEY = 'tabletap_admin_user'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) || null
    } catch {
      return null
    }
  })

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY)
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  const login = (newToken, newUser) => {
    api.clearCache()
    setToken(newToken)
    setUser(newUser)
    try {
      localStorage.setItem(TOKEN_KEY, newToken)
      localStorage.setItem(USER_KEY, JSON.stringify(newUser))
    } catch (e) {
      console.error('Failed to store auth in localStorage:', e)
    }
  }

  const logout = () => {
    api.clearCache()
    setToken(null)
    setUser(null)
    try {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    } catch (e) {
      console.error('Failed to clear auth from localStorage:', e)
    }
    window.location.href = '/admin/login'
  }

  const isAuthenticated = Boolean(token && user)

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
