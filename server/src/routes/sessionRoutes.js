import { Router } from 'express'
import { getSessionById, paySession } from '../controllers/sessionController.js'
import { protect, authorize, tenantScope } from '../middleware/auth.js'

const router = Router()

// All session routes require owner, manager, or reception role + tenant scoping
router.use(protect, authorize('owner', 'manager', 'reception'), tenantScope)

// GET /api/sessions/:id
router.get('/:id', getSessionById)

// POST /api/sessions/:id/pay
router.post('/:id/pay', paySession)

export default router
