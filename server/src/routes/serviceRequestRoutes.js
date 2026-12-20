import { Router } from 'express'
import { protect, tenantScope } from '../middleware/auth.js'
import {
  getServiceRequests,
  markServiceRequestDone,
} from '../controllers/serviceRequestController.js'

const router = Router()

router.use(protect, tenantScope)

router.get('/', getServiceRequests)
router.patch('/:id/done', markServiceRequestDone)

export default router
