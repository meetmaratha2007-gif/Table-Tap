import { Router } from 'express'
import {
  getReportsSummary,
  getDetailedReport,
  exportReportCsv,
  syncGoogleSheet,
} from '../controllers/reportController.js'
import { protect, authorize, tenantScope } from '../middleware/auth.js'

const router = Router()

// Reports require authenticated owner or manager
router.use(protect, tenantScope)
router.get('/summary', authorize('owner', 'manager'), getReportsSummary)
router.get('/detailed', authorize('owner', 'manager'), getDetailedReport)
router.get('/export-csv', authorize('owner', 'manager'), exportReportCsv)
router.post('/sync-google-sheet', authorize('owner', 'manager'), syncGoogleSheet)

export default router
