import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'

const SocketContext = createContext(null)

export const getSocketUrl = () => {
  // In dev mode: connect via same-origin Vite /socket.io WebSocket proxy
  if (import.meta.env.DEV) {
    const envUrl = import.meta.env.VITE_API_URL
    if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
      return envUrl
    }
    return typeof window !== 'undefined' ? window.location.origin : ''
  }

  // In production builds, ALWAYS use VITE_API_URL directly without any dev tricks
  return import.meta.env.VITE_API_URL || ''
}

const SOCKET_URL = getSocketUrl()

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth()
  const [isConnected, setIsConnected] = useState(false)
  const [reconnectTrigger, setReconnectTrigger] = useState(0)
  const socketRef = useRef(null)
  const listenersRef = useRef(new Set())

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
        setIsConnected(false)
      }
      return
    }

    // Connect to WebSocket with JWT token
    const socket = io(SOCKET_URL, {
      auth: { token },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
    })

    socketRef.current = socket

    // Attach any listeners already subscribed before socket init
    for (const entry of listenersRef.current) {
      socket.on(entry.event, entry.callback)
    }

    socket.on('connect', () => {
      setIsConnected(true)
      // Increment reconnectTrigger so pages can refetch
      setReconnectTrigger((prev) => prev + 1)
    })

    socket.on('disconnect', () => {
      setIsConnected(false)
    })

    socket.on('connect_error', (err) => {
      setIsConnected(false)
    })

    // Refetch when tab becomes visible again
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setReconnectTrigger((prev) => prev + 1)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    // 30-second fallback polling interval
    const pollInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        setReconnectTrigger((prev) => prev + 1)
      }
    }, 30000)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      clearInterval(pollInterval)
      socket.disconnect()
      socketRef.current = null
      setIsConnected(false)
    }
  }, [token, isAuthenticated])

  const subscribe = useCallback((event, callback) => {
    const entry = { event, callback }
    listenersRef.current.add(entry)
    const s = socketRef.current
    if (s) {
      s.on(event, callback)
    }
    return () => {
      listenersRef.current.delete(entry)
      const activeSock = socketRef.current
      if (activeSock) {
        activeSock.off(event, callback)
      }
    }
  }, [])

  return (
    <SocketContext.Provider
      value={{
        socket: socketRef.current,
        isConnected,
        reconnectTrigger,
        subscribe,
      }}
    >
      {children}
    </SocketContext.Provider>
  )
}

export const useSocket = () => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider')
  }
  return context
}
