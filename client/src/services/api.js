import axios from 'axios'

const getBaseUrl = () => {
  // In dev mode: ignore localhost/127.0.0.1 VITE_API_URL and use same-origin Vite proxy ('')
  // so LAN mobile scans (192.168.x.x:5173) and HTTPS tunnels never call localhost on the phone.
  if (import.meta.env.DEV) {
    const envUrl = import.meta.env.VITE_API_URL
    if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
      return envUrl
    }
    return ''
  }

  // In production builds, ALWAYS use VITE_API_URL directly without any dev proxy/relative tricks
  return import.meta.env.VITE_API_URL || ''
}

const api = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 12000,
})

// ── In-memory GET cache & in-flight deduplication for instant UI navigation ──
const responseCache = new Map()
const inFlightGets = new Map()

const buildCacheKey = (url, params) => {
  if (!params || Object.keys(params).length === 0) return url
  const qs = new URLSearchParams(params).toString()
  return qs ? `${url}?${qs}` : url
}

export const getTodayStartIso = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

export const getCachedResponse = (url, params) => {
  const key = buildCacheKey(url, params)
  return responseCache.get(key) || null
}

export const clearApiCache = (prefixes) => {
  if (!prefixes || prefixes.length === 0) {
    responseCache.clear()
    return
  }
  const list = Array.isArray(prefixes) ? prefixes : [prefixes]
  for (const key of responseCache.keys()) {
    if (list.some((p) => key.startsWith(p))) {
      responseCache.delete(key)
    }
  }
}

const invalidateRelatedCache = (url = '') => {
  if (url.includes('/api/orders')) {
    clearApiCache(['/api/orders', '/api/tables/status', '/api/reports', '/api/sessions', '/api/guests'])
  } else if (url.includes('/api/sessions')) {
    clearApiCache(['/api/sessions', '/api/tables/status', '/api/orders', '/api/reports'])
  } else if (url.includes('/api/menu-items') || url.includes('/api/categories')) {
    clearApiCache(['/api/menu-items', '/api/categories', '/api/public'])
  } else if (url.includes('/api/tables')) {
    clearApiCache(['/api/tables'])
  } else if (url.includes('/api/staff')) {
    clearApiCache(['/api/staff'])
  } else if (url.includes('/api/restaurant')) {
    clearApiCache(['/api/restaurant', '/api/tables/qr/all'])
  } else {
    clearApiCache()
  }
}

// Wrap api.get with in-flight deduplication and automatic cache population
const rawGet = api.get.bind(api)
api.get = (url, config = {}) => {
  const key = buildCacheKey(url, config?.params)
  if (inFlightGets.has(key)) {
    return inFlightGets.get(key)
  }
  const promise = rawGet(url, config)
    .then((res) => {
      responseCache.set(key, res)
      return res
    })
    .finally(() => {
      inFlightGets.delete(key)
    })
  inFlightGets.set(key, promise)
  return promise
}

api.getCached = getCachedResponse
api.clearCache = clearApiCache
api.prefetch = (url, config = {}) => {
  const key = buildCacheKey(url, config?.params)
  if (responseCache.has(key) || inFlightGets.has(key)) {
    return Promise.resolve(responseCache.get(key))
  }
  return api.get(url, config).catch(() => null)
}

// Request interceptor: attach role-scoped Bearer token (SuperAdmin vs Restaurant Admin)
api.interceptors.request.use(
  (config) => {
    try {
      const url = String(config?.url || '')
      const useSuperAdminToken =
        url.startsWith('/api/superadmin') ||
        (typeof window !== 'undefined' && window.location.pathname.startsWith('/superadmin'))
      const tokenKey = useSuperAdminToken ? 'tabletap_superadmin_token' : 'tabletap_admin_token'
      const token = localStorage.getItem(tokenKey)
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    } catch {}
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor for unified error formatting, cache invalidation, and 401 handling
api.interceptors.response.use(
  (response) => {
    const method = response.config?.method?.toLowerCase()
    if (method && method !== 'get') {
      invalidateRelatedCache(response.config?.url || '')
    }
    return response
  },
  (error) => {
    let message = 'Unable to connect to server. Please check your connection.'

    if (error.response) {
      if (error.response.status === 401) {
        clearApiCache()
        const onSuperAdmin =
          typeof window !== 'undefined' && window.location.pathname.startsWith('/superadmin')
        try {
          if (onSuperAdmin) {
            localStorage.removeItem('tabletap_superadmin_token')
            localStorage.removeItem('tabletap_superadmin_user')
          } else {
            localStorage.removeItem('tabletap_admin_token')
            localStorage.removeItem('tabletap_admin_user')
          }
        } catch {}
        if (onSuperAdmin && window.location.pathname !== '/superadmin/login') {
          window.location.href = '/superadmin/login'
        } else if (
          !onSuperAdmin &&
          window.location.pathname.startsWith('/admin') &&
          window.location.pathname !== '/admin/login'
        ) {
          window.location.href = '/admin/login'
        }
      }

      if (error.response.status === 429) {
        message =
          error.response.data?.message ||
          'Too many requests submitted. Please slow down and try again.'
      } else if (error.response.data?.message) {
        message = error.response.data.message
      } else if (error.response.data?.errors) {
        const errList = Object.values(error.response.data.errors)
        message = errList.join(', ')
      }
    } else if (error.code === 'ECONNABORTED') {
      message = 'Request timed out. Please try again.'
    }

    const enhancedError = new Error(message)
    enhancedError.status = error.response?.status
    enhancedError.data = error.response?.data
    enhancedError.isRateLimit = error.response?.status === 429
    return Promise.reject(enhancedError)
  }
)

export default api
