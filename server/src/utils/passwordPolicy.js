/**
 * Password Policy and Blocklist Enforcement
 */

// Blocklist of common / predictable passwords (case-insensitive)
const PASSWORD_BLOCKLIST = new Set([
  'password',
  'password123',
  'password@123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'demo1234',
  'admin1234',
  'admin@123',
  'tabletap123',
  'welcome123',
  'letmein123',
  'pass12345',
  'iloveyou123',
])

/**
 * Check if a password is on the common passwords blocklist
 * @param {string} password
 * @returns {boolean}
 */
export const isBlockedPassword = (password) => {
  if (!password || typeof password !== 'string') return false
  const lower = password.toLowerCase().trim()
  return PASSWORD_BLOCKLIST.has(lower)
}

/**
 * Validate password according to TableTap security policy:
 * - Minimum 10 characters
 * - Must not equal user email (case-insensitive)
 * - Must not be in common passwords blocklist
 *
 * @param {string} password
 * @param {string} [email]
 * @returns {{ valid: boolean, message?: string }}
 */
export const validatePasswordPolicy = (password, email = '') => {
  if (!password || typeof password !== 'string') {
    return { valid: false, message: 'Password is required' }
  }

  if (password.length < 10) {
    return { valid: false, message: 'Password must be at least 10 characters long' }
  }

  if (email && typeof email === 'string') {
    const cleanEmail = email.toLowerCase().trim()
    const cleanPassword = password.toLowerCase().trim()
    if (cleanPassword === cleanEmail) {
      return { valid: false, message: 'Password cannot be the same as your email address' }
    }
  }

  if (isBlockedPassword(password)) {
    return {
      valid: false,
      message: 'This password is too common or easily guessed. Please choose a stronger password.',
    }
  }

  return { valid: true }
}
