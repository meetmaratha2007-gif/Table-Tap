import { User } from '../models/User.js'
import { disconnectUserSockets } from '../config/socket.js'
import { validatePasswordPolicy } from '../utils/passwordPolicy.js'

// Allowed roles that an owner can manage
const ALLOWED_STAFF_ROLES = ['manager', 'reception', 'staff']

/**
 * @route   POST /api/staff
 * @desc    Create manager, reception, or staff user in owner's restaurant
 * @access  Owner only
 */
export const createStaff = async (req, res, next) => {
  try {
    const { name, email, phone, role, password } = req.body
    const restaurantId = req.user.restaurantId

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Name is required' })
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Email is required' })
    }
    if (!role) {
      return res.status(400).json({ success: false, message: 'Role is required' })
    }

    // Security check: An owner can NEVER create another owner or a superadmin
    if (!ALLOWED_STAFF_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Forbidden: Owners can only create staff with roles: ${ALLOWED_STAFF_ROLES.join(', ')}. Cannot create '${role}'.`,
      })
    }

    const passCheck = validatePasswordPolicy(password, email)
    if (!passCheck.valid) {
      return res.status(400).json({
        success: false,
        message: passCheck.message,
      })
    }

    const normalizedEmail = email.toLowerCase().trim()
    const existing = await User.findOne({ email: normalizedEmail })
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `A user with email '${normalizedEmail}' already exists`,
      })
    }

    const passwordHash = await User.hashPassword(password)

    const staffUser = await User.create({
      restaurantId, // Strictly enforced from owner's authenticated token
      name: name.trim(),
      email: normalizedEmail,
      phone: phone || '',
      role,
      passwordHash,
      isActive: true,
    })

    return res.status(201).json({
      success: true,
      message: 'Staff member created successfully',
      user: {
        id: staffUser._id,
        name: staffUser.name,
        email: staffUser.email,
        phone: staffUser.phone,
        role: staffUser.role,
        restaurantId: staffUser.restaurantId,
        isActive: staffUser.isActive,
        createdAt: staffUser.createdAt,
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/staff
 * @desc    List all staff members for the owner's restaurant
 * @access  Owner only
 */
export const getStaff = async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId

    const staffMembers = await User.find({
      restaurantId,
      role: { $in: ALLOWED_STAFF_ROLES },
    })
      .select('name email phone role isActive lastLoginAt createdAt')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      count: staffMembers.length,
      data: staffMembers,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/staff/:id
 * @desc    Activate/deactivate or reset password for a staff member in owner's restaurant
 * @access  Owner only
 */
export const updateStaff = async (req, res, next) => {
  try {
    const { id } = req.params
    const { isActive, password, name, phone, role } = req.body
    const restaurantId = req.user.restaurantId

    const staffUser = await User.findById(id)
    if (!staffUser) {
      return res.status(404).json({ success: false, message: 'Staff member not found' })
    }

    // Tenant boundary check: must belong to the owner's restaurant
    if (staffUser.restaurantId?.toString() !== restaurantId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot modify staff belonging to another restaurant',
      })
    }

    // Role protection check: cannot modify another owner or superadmin
    if (!ALLOWED_STAFF_ROLES.includes(staffUser.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot modify an owner or superadmin account',
      })
    }

    let shouldDisconnect = false

    if (typeof isActive === 'boolean') {
      staffUser.isActive = isActive
      if (!isActive) shouldDisconnect = true
    }

    if (password) {
      const passCheck = validatePasswordPolicy(password, staffUser.email)
      if (!passCheck.valid) {
        return res.status(400).json({
          success: false,
          message: passCheck.message,
        })
      }
      staffUser.passwordHash = await User.hashPassword(password)
      staffUser.passwordChangedAt = new Date()
      shouldDisconnect = true
    }

    if (name) staffUser.name = name.trim()
    if (phone) staffUser.phone = phone.trim()

    if (role) {
      if (!ALLOWED_STAFF_ROLES.includes(role)) {
        return res.status(400).json({
          success: false,
          message: `Forbidden role. Allowed roles: ${ALLOWED_STAFF_ROLES.join(', ')}`,
        })
      }
      staffUser.role = role
    }

    await staffUser.save()

    // Disconnect user socket sessions immediately if password was reset or account deactivated
    if (shouldDisconnect) {
      disconnectUserSockets(staffUser._id)
    }

    return res.status(200).json({
      success: true,
      message: 'Staff member updated successfully',
      user: {
        id: staffUser._id,
        name: staffUser.name,
        email: staffUser.email,
        phone: staffUser.phone,
        role: staffUser.role,
        isActive: staffUser.isActive,
        updatedAt: staffUser.updatedAt,
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   DELETE /api/staff/:id
 * @desc    Permanently remove a staff member from this restaurant
 * @access  Owner only
 */
export const deleteStaff = async (req, res, next) => {
  try {
    const { id } = req.params
    const restaurantId = req.user.restaurantId

    const deleted = await User.findOneAndDelete({
      _id: id,
      restaurantId,
      role: { $in: ALLOWED_STAFF_ROLES },
    })

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found',
      })
    }

    disconnectUserSockets(deleted._id)

    return res.status(200).json({
      success: true,
      message: 'Staff member removed successfully',
    })
  } catch (error) {
    next(error)
  }
}
