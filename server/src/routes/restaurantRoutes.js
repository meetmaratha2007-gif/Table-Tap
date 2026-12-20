import { Router } from 'express'
import {
  getMyRestaurant,
  updateMyRestaurant,
  uploadRestaurantLogo,
  deleteRestaurantLogo,
} from '../controllers/restaurantController.js'
import { protect, authorize, tenantScope } from '../middleware/auth.js'
import { uploadRateLimiter } from '../middleware/rateLimiter.js'
import { dishImageUploadMiddleware } from '../middleware/uploadMiddleware.js'

const router = Router()

// All restaurant routes require authenticated tenant user
router.use(protect, tenantScope)

// GET /api/restaurant/me: any logged-in restaurant user
router.get('/me', authorize('owner', 'manager', 'reception', 'staff'), getMyRestaurant)

// PATCH /api/restaurant/me: owner only
router.patch('/me', authorize('owner'), updateMyRestaurant)

// Logo upload & deletion: owner only
router.post(
  '/me/logo',
  authorize('owner'),
  uploadRateLimiter,
  dishImageUploadMiddleware,
  uploadRestaurantLogo
)
router.delete('/me/logo', authorize('owner'), uploadRateLimiter, deleteRestaurantLogo)

export default router
