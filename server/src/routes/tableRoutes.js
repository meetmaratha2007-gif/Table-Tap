import { Router } from 'express'
import {
  createTable,
  createTablesBulk,
  getTables,
  getTablesStatus,
  updateTable,
  deleteTable,
  getTableQR,
  getAllTablesQR,
  rotateTableQR,
  rotateAllTablesQR,
} from '../controllers/tableController.js'
import { protect, authorize, tenantScope } from '../middleware/auth.js'

const router = Router()

// Live tables status for owner, manager, and reception
router.get('/status', protect, authorize('owner', 'manager', 'reception'), tenantScope, getTablesStatus)

// Only owner and manager can manage restaurant tables and QR codes
router.use(protect, authorize('owner', 'manager'), tenantScope)

router.post('/', createTable)
router.post('/bulk', createTablesBulk)
router.post('/qr/rotate-all', rotateAllTablesQR)
router.post('/:id/qr/rotate', rotateTableQR)
router.get('/', getTables)
router.get('/qr/all', getAllTablesQR)
router.get('/:id/qr', getTableQR)
router.patch('/:id', updateTable)
router.delete('/:id', deleteTable)

export default router
