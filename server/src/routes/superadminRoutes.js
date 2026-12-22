import { Router } from 'express'
import {
  getPlatformOverview,
  createRestaurantWithOwner,
  getAllRestaurants,
  getRestaurantDetails,
  updateRestaurant,
  resetOwnerPassword,
  deleteRestaurant,
  getAllLeads,
  updateLeadStatus,
  deleteLead,
} from '../controllers/superadminController.js'
import { protect, authorize } from '../middleware/auth.js'

const router = Router()

// All routes require authenticated superadmin
router.use(protect, authorize('superadmin'))

router.get('/overview', getPlatformOverview)

router.get('/restaurants', getAllRestaurants)
router.post('/restaurants', createRestaurantWithOwner)
router.get('/restaurants/:id/details', getRestaurantDetails)
router.patch('/restaurants/:id', updateRestaurant)
router.post('/restaurants/:id/reset-owner-password', resetOwnerPassword)
router.delete('/restaurants/:id', deleteRestaurant)

router.get('/leads', getAllLeads)
router.patch('/leads/:id', updateLeadStatus)
router.delete('/leads/:id', deleteLead)

export default router
