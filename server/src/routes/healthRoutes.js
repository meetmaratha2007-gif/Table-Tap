import { Router } from 'express'
import mongoose from 'mongoose'

const router = Router()

router.get('/', (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1
  const uptime = Math.floor(process.uptime())

  if (!isDbConnected) {
    return res.status(503).json({
      status: 'degraded',
      db: 'down',
      uptime,
    })
  }

  return res.status(200).json({
    status: 'ok',
    db: 'up',
    uptime,
  })
})

export default router
