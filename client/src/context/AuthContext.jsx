import React, { createContext, useContext, useState } from 'react'
import api from '../services/api'

// Separate storage keys so SuperAdmin and Restaurant Admin (owner/staff)
// can stay logged in simultaneously across tabs without overwriting each other.
const ADMIN_TOKEN_KEY = 'tabletap_admin_token'
const ADMIN_USER_KEY = 'tabletap_admin_user'
const SA_TOKEN_KEY = 'tabletap_superadmin_token'
const SA_USER_KEY = 'tabletap_superadmin_user'

const isSuperAdminPath = () =>
  typeof window !== 'undefined' && window.location.pathname.startsWith('/superadmin')

const getKeysForPath = () =>
  isSuperAdminPath()
    ? { tokenKey: SA_TOKEN_KEY, userKey: SA_USER_KEY }
    : { tokenKey: ADMIN_TOKEN_KEY, userKey: ADMIN_USER_KEY }

const getKeysForRole = (role) =>
  role === 'superadmin'
    ? { tokenKey: SA_TOKEN_KEY, userKey: SA_USER_KEY }
    : { tokenKey: ADMIN_TOKEN_KEY, userKey: ADMIN_USER_KEY }

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    try {
      const { tokenKey } = getKeysForPath()
      return localStorage.getItem(tokenKey) || null
    } catch {
      return null
    }
  })

  const [user, setUser] = useState(() => {
    try {
      const { userKey } = getKeysForPath()
      const saved = localStorage.getItem(userKey)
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
      const { tokenKey, userKey } = getKeysForRole(newUser?.role)
      localStorage.setItem(tokenKey, newToken)
      localStorage.setItem(userKey, JSON.stringify(newUser))
    } catch (e) {
      console.error('Failed to store auth in localStorage:', e)
    }
  }

  const logout = () => {
    api.clearCache()
    const inSuperAdmin = isSuperAdminPath() || user?.role === 'superadmin'
    const { tokenKey, userKey } = inSuperAdmin
      ? { tokenKey: SA_TOKEN_KEY, userKey: SA_USER_KEY }
      : { tokenKey: ADMIN_TOKEN_KEY, userKey: ADMIN_USER_KEY }
    setToken(null)
    setUser(null)
    try {
      localStorage.removeItem(tokenKey)
      localStorage.removeItem(userKey)
    } catch (e) {
      console.error('Failed to clear auth from localStorage:', e)
    }
    window.location.href = inSuperAdmin ? '/superadmin/login' : '/admin/login'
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
