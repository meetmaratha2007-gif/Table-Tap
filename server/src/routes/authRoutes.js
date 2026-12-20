import { Router } from 'express'
import { login, getMe, changePassword } from '../controllers/authController.js'
import { loginRateLimiter } from '../middleware/rateLimiter.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.post('/login', loginRateLimiter, login)
router.get('/me', protect, getMe)
router.patch('/change-password', protect, changePassword)

export default router
