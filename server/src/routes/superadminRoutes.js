import { Router } from 'express'
import {
  createRestaurantWithOwner,
  getAllRestaurants,
  updateRestaurant,
} from '../controllers/superadminController.js'
import { protect, authorize } from '../middleware/auth.js'

const router = Router()

// All routes here require superadmin role
router.use(protect, authorize('superadmin'))

router.post('/restaurants', createRestaurantWithOwner)
router.get('/restaurants', getAllRestaurants)
router.patch('/restaurants/:id', updateRestaurant)

export default router
