import { User } from '../models/User.js'
import { Restaurant } from '../models/Restaurant.js'
import { generateToken } from '../utils/jwt.js'
import { validatePasswordPolicy } from '../utils/passwordPolicy.js'

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user & return JWT + user info
 * @access  Public (Rate limited)
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      })
    }

    const normalizedEmail = email.toLowerCase().trim()

    // Query user including passwordHash
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash')

    // Same generic error message for non-existent user or invalid password
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      })
    }

    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      })
    }

    // Check user active status
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Your account has been deactivated. Please contact your administrator.',
      })
    }

    // Check restaurant active status for non-superadmin
    if (user.role !== 'superadmin' && user.restaurantId) {
      const restaurant = await Restaurant.findById(user.restaurantId)
      if (!restaurant || !restaurant.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Restaurant account is deactivated. Please contact support.',
        })
      }
    }

    // Update lastLoginAt
    user.lastLoginAt = new Date()
    await user.save({ validateBeforeSave: false })

    const token = generateToken(user)

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        restaurantId: user.restaurantId,
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   GET /api/auth/me
 * @desc    Get currently logged-in user profile
 * @access  Private (Bearer token)
 */
export const getMe = async (req, res, next) => {
  try {
    const user = req.user

    let restaurant = null
    if (user.restaurantId) {
      restaurant = await Restaurant.findById(user.restaurantId).select('name slug plan isActive settings')
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        restaurantId: user.restaurantId,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
      },
      restaurant,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * @route   PATCH /api/auth/change-password
 * @desc    Change own password for currently logged-in user
 * @access  Private (Bearer token)
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body

    if (!currentPassword) {
      return res.status(400).json({ success: false, message: 'Current password is required' })
    }

    const passCheck = validatePasswordPolicy(newPassword, req.user.email)
    if (!passCheck.valid) {
      return res.status(400).json({
        success: false,
        message: passCheck.message,
      })
    }

    // Load user with passwordHash
    const user = await User.findById(req.user._id).select('+passwordHash')
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }

    const isMatch = await user.comparePassword(currentPassword)
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Incorrect current password' })
    }

    user.passwordHash = await User.hashPassword(newPassword)
    user.passwordChangedAt = new Date()
    await user.save()

    // Issue fresh JWT token
    const token = generateToken(user)

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        restaurantId: user.restaurantId,
      },
    })
  } catch (error) {
    next(error)
  }
}
