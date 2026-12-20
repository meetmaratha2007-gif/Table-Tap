import jwt from 'jsonwebtoken'

/**
 * Generate 7-day JWT containing userId, role, and restaurantId
 * @param {Object} user - Mongoose User document or plain object
 * @returns {string} Signed JWT
 */
export const generateToken = user => {
  return jwt.sign(
    {
      userId: user._id,
      email: user.email,
      role: user.role,
      restaurantId: user.restaurantId || null,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )
}
