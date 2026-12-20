import mongoose from 'mongoose'
import { Category } from '../models/Category.js'
import { MenuItem } from '../models/MenuItem.js'
import { clearMenuCache } from '../utils/menuCache.js'

/**
 * @route   POST /api/categories
 * @desc    Create a category
 * @access  Owner, Manager
 */
export const createCategory = async (req, res, next) => {
  try {
    const { name, nameHi, sortOrder, isActive } = req.body
    const restaurantId = req.user.restaurantId

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required' })
    }

    const category = await Category.create({
      restaurantId,
      name: name.trim(),
      nameHi: nameHi ? nameHi.trim() : '',
      sortOrder: typeof sortOrder === 'number' ? sortOrder : 0,
      isActive: typeof isActive === 'boolean' ? isActive : true,
    })

    // Invalidate public menu cache
    clearMenuCache(restaurantId)

    return res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/categories
 * @desc    Get all categories for the restaurant
 * @access  Any authenticated restaurant staff (owner, manager, reception, staff)
 */
export const getCategories = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId

    const categories = await Category.find({ restaurantId }).sort({ sortOrder: 1, name: 1 })

    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/categories/:id
 * @desc    Update category (whitelist: name, nameHi, sortOrder, isActive)
 * @access  Owner, Manager
 */
export const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params
    const restaurantId = req.user.restaurantId

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID' })
    }

    const category = await Category.findOne({ _id: id, restaurantId })
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found in your restaurant' })
    }

    const { name, nameHi, sortOrder, isActive } = req.body

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ success: false, message: 'Category name cannot be empty' })
      }
      category.name = name.trim()
    }
    if (nameHi !== undefined) category.nameHi = nameHi.trim()
    if (typeof sortOrder === 'number') category.sortOrder = sortOrder
    if (typeof isActive === 'boolean') category.isActive = isActive

    await category.save()

    // Invalidate public menu cache
    clearMenuCache(restaurantId)

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      category,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   DELETE /api/categories/:id
 * @desc    Delete category (block if it still contains menu items)
 * @access  Owner, Manager
 */
export const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params
    const restaurantId = req.user.restaurantId

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID' })
    }

    const category = await Category.findOne({ _id: id, restaurantId })
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found in your restaurant' })
    }

    // Check if category has any menu items
    const itemCount = await MenuItem.countDocuments({
      categoryId: category._id,
      restaurantId,
    })

    if (itemCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category containing ${itemCount} menu item(s). Please reassign or delete items first.`,
      })
    }

    await Category.deleteOne({ _id: category._id, restaurantId })

    // Invalidate public menu cache
    clearMenuCache(restaurantId)

    return res.status(200).json({
      success: true,
      message: `Category '${category.name}' deleted successfully`,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/categories/reorder
 * @desc    Reorder multiple categories [{ id, sortOrder }]
 * @access  Owner, Manager
 */
export const reorderCategories = async (req, res, next) => {
  try {
    const { items } = req.body
    const restaurantId = req.user.restaurantId

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Expected an array of items [{ id, sortOrder }]',
      })
    }

    // Execute bulk update scoped strictly to this restaurant
    const bulkOps = items
      .filter(item => item && mongoose.Types.ObjectId.isValid(item.id))
      .map(item => ({
        updateOne: {
          filter: { _id: item.id, restaurantId },
          update: { $set: { sortOrder: Number(item.sortOrder) || 0 } },
        },
      }))

    if (bulkOps.length > 0) {
      await Category.bulkWrite(bulkOps)
    }

    // Invalidate public menu cache
    clearMenuCache(restaurantId)

    return res.status(200).json({
      success: true,
      message: 'Categories reordered successfully',
    })
  } catch (error) {
    next(error)
  }
}
