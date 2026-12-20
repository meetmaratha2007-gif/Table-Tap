import 'dotenv/config'
import http from 'http'
import mongoose from 'mongoose'
import app from './app.js'
import { validateEnv } from './config/envValidation.js'
import { connectDB } from './config/db.js'
import { initSocket } from './config/socket.js'

// 1. Unhandled errors handlers
process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION]', err.name, err.message, err.stack)
  process.exit(1)
})

process.on('unhandledRejection', (reason) => {
  console.error(
    '[UNHANDLED REJECTION]',
    reason instanceof Error ? `${reason.name}: ${reason.message}\n${reason.stack}` : reason
  )
  process.exit(1)
})

// 2. Validate environment configuration on startup
validateEnv()

const PORT = process.env.PORT || 5001

const startServer = async () => {
  // Connect to database (Atlas or embedded local fallback)
  await connectDB()

  // Create HTTP server
  const httpServer = http.createServer(app)

  // Initialize Socket.io
  initSocket(httpServer)

  const server = httpServer.listen(PORT, () => {
    console.log(`🚀 TableTap Server running on http://localhost:${PORT}`)
    console.log(`📡 Client URL allowed: ${process.env.CLIENT_URL || 'http://localhost:5173'}`)
    console.log(`🏥 Health check: http://localhost:${PORT}/api/health`)
  })

  // Graceful shutdown handling (SIGTERM & SIGINT)
  const shutdown = (signal) => {
    console.log(`\nReceived ${signal}. Shutting down server gracefully...`)
    server.close(async () => {
      console.log('HTTP and WebSocket server closed.')
      try {
        if (mongoose.connection.readyState !== 0) {
          await mongoose.connection.close(false)
          console.log('MongoDB connection closed cleanly.')
        }
      } catch (err) {
        console.error('Error closing MongoDB connection:', err.message)
      }
      process.exit(0)
    })

    // Force close after 10 seconds if graceful shutdown takes too long
    setTimeout(() => {
      console.error('Forced shutdown: connections did not close in time.')
      process.exit(1)
    }, 10000).unref()
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

startServer()
