import { Router } from 'express'
import {
  createCategory,
  getCategories,
  updateCategory,
  deleteCategory,
  reorderCategories,
} from '../controllers/categoryController.js'
import { protect, authorize, tenantScope } from '../middleware/auth.js'

const router = Router()

// All category routes require authenticated tenant user
router.use(protect, tenantScope)

// Read: any restaurant user (owner, manager, reception, staff)
router.get('/', authorize('owner', 'manager', 'reception', 'staff'), getCategories)

// Write & Manage: owner and manager only
router.post('/', authorize('owner', 'manager'), createCategory)
router.patch('/reorder', authorize('owner', 'manager'), reorderCategories)
router.patch('/:id', authorize('owner', 'manager'), updateCategory)
router.delete('/:id', authorize('owner', 'manager'), deleteCategory)

export default router
