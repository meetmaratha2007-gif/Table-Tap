import { Router } from 'express'
import {
  createMenuItem,
  getMenuItems,
  updateMenuItem,
  deleteMenuItem,
  reorderMenuItems,
  toggleAvailability,
  uploadDishImage,
  deleteDishImage,
} from '../controllers/menuItemController.js'
import { protect, authorize, tenantScope } from '../middleware/auth.js'
import { uploadRateLimiter } from '../middleware/rateLimiter.js'
import { dishImageUploadMiddleware } from '../middleware/uploadMiddleware.js'

const router = Router()

// All menu item routes require authenticated tenant user
router.use(protect, tenantScope)

// Available to any authenticated restaurant staff (owner, manager, reception, staff)
router.get('/', authorize('owner', 'manager', 'reception', 'staff'), getMenuItems)
router.patch('/:id/availability', authorize('owner', 'manager', 'reception', 'staff'), toggleAvailability)

// Owner and manager only
router.post('/', authorize('owner', 'manager'), createMenuItem)
router.patch('/reorder', authorize('owner', 'manager'), reorderMenuItems)
router.patch('/:id', authorize('owner', 'manager'), updateMenuItem)
router.delete('/:id', authorize('owner', 'manager'), deleteMenuItem)

// Dish image upload and deletion (Owner and Manager only, rate limited)
router.post(
  '/:id/image',
  authorize('owner', 'manager'),
  uploadRateLimiter,
  dishImageUploadMiddleware,
  uploadDishImage
)
router.delete(
  '/:id/image',
  authorize('owner', 'manager'),
  uploadRateLimiter,
  deleteDishImage
)

export default router
