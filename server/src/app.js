import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import os from 'os'
import { requestLogger } from './middleware/requestLogger.js'
import healthRoutes from './routes/healthRoutes.js'
import authRoutes from './routes/authRoutes.js'
import superadminRoutes from './routes/superadminRoutes.js'
import staffRoutes from './routes/staffRoutes.js'
import leadRoutes from './routes/leadRoutes.js'
import tableRoutes from './routes/tableRoutes.js'
import categoryRoutes from './routes/categoryRoutes.js'
import menuItemRoutes from './routes/menuItemRoutes.js'
import publicRoutes from './routes/publicRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import sessionRoutes from './routes/sessionRoutes.js'
import restaurantRoutes from './routes/restaurantRoutes.js'
import reportRoutes from './routes/reportRoutes.js'
import guestRoutes from './routes/guestRoutes.js'
import serviceRequestRoutes from './routes/serviceRequestRoutes.js'
import billRoutes from './routes/billRoutes.js'
import { UPLOAD_DIR, initUploadDir } from './utils/imageService.js'
import { notFoundHandler } from './middleware/notFoundHandler.js'
import { errorHandler } from './middleware/errorHandler.js'

// Initialize disk storage directory for uploaded assets
initUploadDir()

const app = express()

// Trust reverse proxy (Render, Vercel, AWS ALB, Nginx) for accurate IP rate limiting
app.set('trust proxy', 1)

// 1. Security Headers & Request Logger
// Allow cross-origin resource policy so images can be rendered across client/server origins
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
)
app.use(requestLogger)

// 2. CORS - Exact allow-list built from CLIENT_URL and PUBLIC_APP_URL
const parseOrigins = (str) => {
  if (!str) return []
  return str
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}

export const getAllowedOrigins = () => {
  const isProd = process.env.NODE_ENV === 'production'
  const clientUrlEnv = process.env.CLIENT_URL
  const publicAppUrlEnv = process.env.PUBLIC_APP_URL

  if (isProd && (!clientUrlEnv || !clientUrlEnv.trim())) {
    console.error('\n============================================================')
    console.error('❌ FATAL CONFIG ERROR: CLIENT_URL is required in production')
    console.error('============================================================\n')
    process.exit(1)
  }

  const origins = [
    ...parseOrigins(clientUrlEnv),
    ...parseOrigins(publicAppUrlEnv),
  ]

  // In development, ensure localhost and active WiFi LAN IPs are present
  if (!isProd) {
    if (origins.length === 0) {
      origins.push('http://localhost:5173')
    }
    origins.push('http://127.0.0.1:5173')

    // Automatically allow local LAN WiFi IP on ports 5173 and 5174 in development
    try {
      const nets = os.networkInterfaces()
      for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
          if (net.family === 'IPv4' && !net.internal) {
            origins.push(`http://${net.address}:5173`)
            origins.push(`http://${net.address}:5174`)
          }
        }
      }
    } catch {}
  }

  return Array.from(new Set(origins))
}

export const isAllowedOrigin = (origin) => {
  if (!origin) return true // Allow requests with no origin (curl, server-to-server)
  const cleanOrigin = origin.replace(/\/+$/, '')
  const allowed = getAllowedOrigins()
  return allowed.includes(cleanOrigin)
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || isAllowedOrigin(origin)) {
        return callback(null, true)
      }
      return callback(null, false)
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

// 3. Static Files (/uploads) - Dish Photos
app.use(
  '/uploads',
  (req, res, next) => {
    // Block path traversal attempts (both decoded and url-encoded)
    const rawUrl = req.url || ''
    if (
      rawUrl.includes('..') ||
      rawUrl.includes('%2e') ||
      rawUrl.includes('%2E') ||
      req.path.includes('..')
    ) {
      return res.status(403).json({ error: 'Access denied' })
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    next()
  },
  express.static(UPLOAD_DIR, {
    dotfiles: 'deny',
    index: false,
    redirect: false,
  })
)

// 4. Body Parsers
app.use(express.json({ limit: '100kb' }))
app.use(express.urlencoded({ extended: true, limit: '100kb' }))

// 5. API Routes
app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/superadmin', superadminRoutes)
app.use('/api/staff', staffRoutes)
app.use('/api/leads', leadRoutes)
app.use('/api/tables', tableRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/menu-items', menuItemRoutes)
app.use('/api/public', publicRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/sessions', sessionRoutes)
app.use('/api/restaurant', restaurantRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/guests', guestRoutes)
app.use('/api/service-requests', serviceRequestRoutes)
app.use('/api/bills', billRoutes)

// 6. 404 Not Found Handler
app.use(notFoundHandler)

// 7. Central Error Handling Middleware
app.use(errorHandler)

export default app
