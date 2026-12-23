import { Router } from 'express'
import { listBills, createBill, payBill, deleteBill, getUpiQr } from '../controllers/billController.js'
import { protect, authorize, tenantScope } from '../middleware/auth.js'

const router = Router()

router.use(protect, authorize('owner', 'manager', 'reception'), tenantScope)

router.get('/', listBills)
router.get('/upi-qr', getUpiQr)
router.post('/', createBill)
router.post('/:id/pay', payBill)
router.delete('/:id', authorize('owner', 'manager'), deleteBill)

export default router
