import { Router } from 'express'
import {
  getMyRestaurant,
  updateMyRestaurant,
  uploadRestaurantLogo,
  deleteRestaurantLogo,
  uploadRestaurantBanner,
  deleteRestaurantBanner,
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

// Ordering-screen hero banners (3 slots: index 0, 1, 2): owner only
router.post(
  '/me/banners/:index',
  authorize('owner'),
  uploadRateLimiter,
  dishImageUploadMiddleware,
  uploadRestaurantBanner
)
router.delete('/me/banners/:index', authorize('owner'), uploadRateLimiter, deleteRestaurantBanner)

export default router
