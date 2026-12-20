import { Router } from 'express'
import { createLead, getLeads, updateLeadStatus } from '../controllers/leadController.js'
import { leadRateLimiter } from '../middleware/rateLimiter.js'
import { protect, authorize } from '../middleware/auth.js'

const router = Router()

// Public rate-limited lead submission from landing page
router.post('/', leadRateLimiter, createLead)

// Superadmin only: View all leads & update lead pipeline status
router.get('/', protect, authorize('superadmin'), getLeads)
router.patch('/:id', protect, authorize('superadmin'), updateLeadStatus)

export default router
