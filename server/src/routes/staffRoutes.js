import { Router } from 'express'
import { createStaff, getStaff, updateStaff, deleteStaff } from '../controllers/staffController.js'
import { protect, authorize, tenantScope } from '../middleware/auth.js'

const router = Router()

// Only restaurant owners can manage staff in their tenant restaurant
router.use(protect, authorize('owner'), tenantScope)

router.post('/', createStaff)
router.get('/', getStaff)
router.patch('/:id', updateStaff)
router.delete('/:id', deleteStaff)

export default router
