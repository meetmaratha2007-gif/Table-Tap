import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'
import { Restaurant } from '../models/Restaurant.js'

/**
 * Protect Middleware:
 * Verifies JWT token from Authorization header, validates active user and active restaurant,
 * and attaches sanitized user object to req.user.
 */
export const protect = async (req, res, next) => {
  try {
    let token

    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1]
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized: Access token missing',
      })
    }

    // Verify token using strictly configured JWT_SECRET
    let decoded
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: err.name === 'TokenExpiredError' ? 'Token expired. Please log in again' : 'Invalid token signature',
      })
    }

    // Load active user (with safe email fallback in dev in-memory DB mode)
    let user = await User.findById(decoded.userId)
    if (!user && process.env.USE_MEMORY_DB === 'true' && process.env.NODE_ENV !== 'production' && decoded.email) {
      user = await User.findOne({ email: decoded.email.toLowerCase().trim(), isActive: true })
    }
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists',
      })
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Your account has been deactivated. Please contact your administrator',
      })
    }

    // Check if user changed password after token was issued
    if (user.passwordChangedAt) {
      const changedTimestamp = Math.floor(user.passwordChangedAt.getTime() / 1000)
      if (decoded.iat && decoded.iat < changedTimestamp) {
        return res.status(401).json({
          success: false,
          message: 'Password was recently changed. Please log in again',
        })
      }
    }

    // If user is tied to a restaurant, ensure restaurant is still active
    if (user.role !== 'superadmin' && user.restaurantId) {
      const restaurant = await Restaurant.findById(user.restaurantId)
      if (!restaurant || !restaurant.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Restaurant account is deactivated or no longer active',
        })
      }
    }

    req.user = user
    next()
  } catch (error) {
    next(error)
  }
}

/**
 * Authorize Middleware:
 * Restricts access to specific role(s).
 * @param  {...string} roles
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized',
      })
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Role '${req.user.role}' is not allowed to access this resource`,
      })
    }

    next()
  }
}

/**
 * Multi-Tenant Scope Middleware:
 * For non-superadmin users, ALWAYS enforce restaurantId from the cryptographically verified JWT token
 * (req.user.restaurantId). NEVER take or trust restaurantId from the client request body, query params,
 * or route parameters. This strictly prevents Insecure Direct Object Reference (IDOR) attacks, cross-tenant
 * tampering, and data leakage across restaurants sharing the database.
 */
export const tenantScope = (req, res, next) => {
  if (req.user.role === 'superadmin') {
    // Superadmin has global tenant access and can specify target restaurant in params/body/query
    req.tenantRestaurantId = req.params.restaurantId || req.body?.restaurantId || req.query?.restaurantId || null
    return next()
  }

  if (!req.user.restaurantId) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: User is not associated with any restaurant',
    })
  }

  // Force tenant restaurantId from token
  req.tenantRestaurantId = req.user.restaurantId.toString()
  if (req.body && typeof req.body === 'object') {
    req.body.restaurantId = req.user.restaurantId
  }

  next()
}
