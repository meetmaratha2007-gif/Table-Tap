import { Router } from 'express'
import { getGuests, updateGuestBirthday } from '../controllers/guestController.js'
import { protect, authorize, tenantScope } from '../middleware/auth.js'

const router = Router()

router.use(protect, tenantScope)
router.get('/', authorize('owner', 'manager', 'reception'), getGuests)
router.patch('/:id', authorize('owner', 'manager', 'reception'), updateGuestBirthday)

export default router
