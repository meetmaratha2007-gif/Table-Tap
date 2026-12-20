import rateLimit from 'express-rate-limit'

// Limit lead submissions: max 5 requests per 15 minutes per IP
export const leadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many demo requests submitted from this IP address. Please wait 15 minutes before trying again.',
      rateLimited: true,
    })
  },
})

// Limit auth/login attempts: max 10 attempts per 15 minutes per IP (relaxed in development)
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 10 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many login attempts from this IP address. Please wait 15 minutes before trying again.',
      rateLimited: true,
    })
  },
})

// Limit public menu fetching: max 600 requests per 5 minutes per IP.
// Set to 600 because restaurant guests connected to in-house dining Wi-Fi share
// a single NAT public IP address. Many concurrent guests scanning QR codes from their
// smartphones on the same Wi-Fi must not get throttled. The 10-second in-memory cache
// keeps server and database load extremely low.
export const publicMenuRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many menu requests from this network. Please wait a moment and try again.',
      rateLimited: true,
    })
  },
})

// Limit public order submissions per IP: max 100 requests per 10 minutes (shared restaurant Wi-Fi)
export const publicOrderIpRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many order requests from this network. Please wait a few moments before trying again.',
      rateLimited: true,
    })
  },
})

// Limit orders per table: max 10 orders per 10 minutes per table (relaxed in development)
export const publicOrderTableRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: process.env.NODE_ENV === 'production' ? 10 : 100,
  keyGenerator: (req) => `${req.params.slug || 'unknown'}:${req.body?.tableNumber || 'unknown'}`,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many orders submitted for this table within 10 minutes. Please wait before ordering more.',
      rateLimited: true,
    })
  },
})

// Limit order status polling per IP: max 120 requests per 5 minutes
export const publicOrderStatusRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many status check requests. Please slow down.',
      rateLimited: true,
    })
  },
})

// In-memory tracker for failed QR security token attempts: max 20 per 10 minutes per IP
const failedQrAttempts = new Map() // ip -> timestamp[]

export const checkQrFailureLimit = (ip) => {
  if (!ip) return false
  const limit = process.env.NODE_ENV === 'production' ? 20 : 100
  const now = Date.now()
  const windowMs = 10 * 60 * 1000 // 10 minutes
  const timestamps = (failedQrAttempts.get(ip) || []).filter((t) => now - t < windowMs)
  failedQrAttempts.set(ip, timestamps)
  return timestamps.length >= limit
}

export const recordQrFailure = (ip) => {
  if (!ip) return
  const now = Date.now()
  const windowMs = 10 * 60 * 1000 // 10 minutes
  const timestamps = (failedQrAttempts.get(ip) || []).filter((t) => now - t < windowMs)
  timestamps.push(now)
  failedQrAttempts.set(ip, timestamps)
}

// Limit dish image uploads: max 30 per 10 minutes per user
export const uploadRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many image uploads. Please wait a few minutes before trying again.',
      rateLimited: true,
    })
  },
})
