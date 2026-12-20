import { Router } from 'express'
import { protect, tenantScope } from '../middleware/auth.js'
import { getStaffOrders, updateOrderStatus } from '../controllers/orderController.js'

const router = Router()

// All staff order routes require authenticated restaurant user and tenant scoping
router.use(protect, tenantScope)

// GET /api/orders?status=&active=true&since=
router.get('/', getStaffOrders)

// PATCH /api/orders/:id/status
router.patch('/:id/status', updateOrderStatus)

export default router
