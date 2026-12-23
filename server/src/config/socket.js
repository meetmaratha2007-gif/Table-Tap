import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'
import { isAllowedOrigin } from '../app.js'
import { Restaurant } from '../models/Restaurant.js'
import { TableSession } from '../models/TableSession.js'
import { registerGameHandlers } from '../utils/gameRooms.js'

let io = null

/**
 * Verify a customer's open TableSession and join its scoped socket room
 */
async function joinCustomerRooms(socket, { slug, tableNumber, sessionToken }) {
  if (!slug || typeof slug !== 'string') return
  const restaurant = await Restaurant.findOne({
    slug: slug.toLowerCase().trim(),
    isActive: true,
  })
    .select('_id')
    .lean()

  if (!restaurant) return

  // Public room receives ONLY public menu availability & game lobby events (never staff-only order:new)
  const restIdStr = restaurant._id.toString()
  socket.customerRestaurantId = restIdStr
  if (tableNumber) {
    socket.customerTableNumber = String(tableNumber).trim()
  }
  socket.join(`public:${restIdStr}`)

  if (sessionToken && tableNumber) {
    const session = await TableSession.findOne({
      restaurantId: restaurant._id,
      tableNumber: String(tableNumber).trim(),
      sessionToken: String(sessionToken).trim(),
      status: 'open',
    })
      .select('_id')
      .lean()

    if (session) {
      socket.join(`session:${session._id.toString()}`)
    }
  }
}

/**
 * Initialize Socket.io on the HTTP server with JWT authentication for staff
 * and scoped public/session channels for customer table views.
 * @param {import('http').Server} httpServer
 */
export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || isAllowedOrigin(origin)) {
          return callback(null, true)
        }
        return callback(new Error('Origin not allowed by Socket.io CORS'), false)
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
  })

  // Authentication middleware: staff JWT OR customer public/session handshake
  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.split(' ')[1]
          : null)

      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        socket.user = decoded
        socket.isCustomer = false
        return next()
      }

      const { slug } = socket.handshake.auth || {}
      if (slug && typeof slug === 'string') {
        socket.isCustomer = true
        return next()
      }

      return next(new Error('Authentication error: Token or restaurant slug required'))
    } catch (err) {
      return next(new Error('Authentication error: Invalid or expired token'))
    }
  })

  io.on('connection', async (socket) => {
    if (socket.isCustomer) {
      const { slug, tableNumber, sessionToken } = socket.handshake.auth || {}
      try {
        await joinCustomerRooms(socket, { slug, tableNumber, sessionToken })
      } catch {}

      registerGameHandlers(io, socket)

      // Allow customer page to join its session room immediately after placing first order
      socket.on('customer:join_session', async (payload = {}) => {
        try {
          await joinCustomerRooms(socket, {
            slug: payload.slug || slug,
            tableNumber: payload.tableNumber || tableNumber,
            sessionToken: payload.sessionToken,
          })
        } catch {}
      })

      return
    }

    const { userId, role, restaurantId } = socket.user || {}

    // Join user-specific room for targeted disconnects (e.g. password reset / deactivation)
    if (userId) {
      socket.join(`user:${userId.toString()}`)
    }

    // Automatically join staff socket to their tenant room
    if (restaurantId) {
      const room = `restaurant:${restaurantId}`
      socket.join(room)
      console.log(`🔌 Staff socket connected: user=${userId} (${role}) joined ${room}`)
    }

    socket.on('disconnect', () => {
      // Clean disconnect
    })
  })

  return io
}

/**
 * Get the active Socket.io instance
 */
export const getIO = () => {
  return io
}

/**
 * Emit dish availability change to both staff and public customer rooms
 * @param {string|ObjectId} restaurantId
 * @param {{ itemId: string, isAvailable: boolean }} data
 */
export const emitMenuAvailability = (restaurantId, data) => {
  if (!io) return
  const payload = {
    itemId: data.itemId,
    isAvailable: data.isAvailable,
    timestamp: new Date().toISOString(),
  }
  const restId = restaurantId.toString()
  io.to(`restaurant:${restId}`).to(`public:${restId}`).emit('menu:availability', payload)
}

/**
 * Disconnect all active sockets for a specific user (on deactivation or password reset)
 * @param {string|ObjectId} userId
 */
export const disconnectUserSockets = (userId) => {
  if (!io || !userId) return
  io.in(`user:${userId.toString()}`).disconnectSockets(true)
}
