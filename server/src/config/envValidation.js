/**
 * Environment Variables Startup Validation
 * Validates critical environment configuration without exposing any secret values.
 */

export const validateEnv = () => {
  const isProd = process.env.NODE_ENV === 'production'
  const errors = []
  const warnings = []
  const statusReport = []

  // Helper to record status
  const record = (name, isOk, reason = '') => {
    statusReport.push({ name, status: isOk ? 'OK' : (reason || 'MISSING') })
  }

  // 1. PORT
  const port = process.env.PORT
  if (!port || isNaN(Number(port))) {
    if (isProd) {
      errors.push('PORT is required in production and must be a valid number')
      record('PORT', false, 'MISSING')
    } else {
      record('PORT', true) // Default port 5001 will be used
    }
  } else {
    record('PORT', true)
  }

  // 2. MONGO_URI
  const mongoUri = process.env.MONGO_URI
  const hasMongoPlaceholder = mongoUri && (mongoUri.includes('<username>') || mongoUri.includes('<password>'))
  if (!mongoUri || hasMongoPlaceholder) {
    if (isProd) {
      errors.push(hasMongoPlaceholder ? 'MONGO_URI contains unconfigured placeholder values (<username> / <password>)' : 'MONGO_URI is required in production')
      record('MONGO_URI', false, hasMongoPlaceholder ? 'INVALID (contains placeholder)' : 'MISSING')
    } else {
      if (process.env.USE_MEMORY_DB === 'true') {
        record('MONGO_URI', true)
      } else if (hasMongoPlaceholder) {
        warnings.push('MONGO_URI contains placeholder values; in-memory fallback may be used in development')
        record('MONGO_URI', false, 'PLACEHOLDER')
      } else {
        record('MONGO_URI', false, 'MISSING')
      }
    }
  } else {
    record('MONGO_URI', true)
  }

  // 3. JWT_SECRET
  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret || jwtSecret.trim().length < 32) {
    if (isProd) {
      errors.push('JWT_SECRET is required and must be at least 32 characters long in production')
      record('JWT_SECRET', false, !jwtSecret ? 'MISSING' : 'TOO SHORT (<32 chars)')
    } else {
      warnings.push('JWT_SECRET is missing or shorter than 32 characters')
      record('JWT_SECRET', false, !jwtSecret ? 'MISSING' : 'WEAK (<32 chars)')
    }
  } else {
    record('JWT_SECRET', true)
  }

  // 4. CLIENT_URL
  const clientUrl = process.env.CLIENT_URL
  if (!clientUrl || !clientUrl.trim()) {
    if (isProd) {
      errors.push('CLIENT_URL is required in production for CORS and security allow-lists')
      record('CLIENT_URL', false, 'MISSING')
    } else {
      record('CLIENT_URL', true)
    }
  } else {
    record('CLIENT_URL', true)
  }

  // 5. PUBLIC_APP_URL
  const publicAppUrl = process.env.PUBLIC_APP_URL
  if (!publicAppUrl || !publicAppUrl.trim()) {
    if (isProd) {
      errors.push('PUBLIC_APP_URL is required in production and must start with https://')
      record('PUBLIC_APP_URL', false, 'MISSING')
    } else {
      warnings.push('PUBLIC_APP_URL is not set; defaulting to local address')
      record('PUBLIC_APP_URL', true)
    }
  } else if (isProd && !publicAppUrl.trim().toLowerCase().startsWith('https://')) {
    errors.push('PUBLIC_APP_URL in production must start with https:// for customer QR safety')
    record('PUBLIC_APP_URL', false, 'INVALID (must start with https://)')
  } else {
    record('PUBLIC_APP_URL', true)
  }

  // Log clean status (names and status only, never values!)
  console.log('📋 Startup Environment Check:')
  for (const item of statusReport) {
    const symbol = item.status === 'OK' ? '✅' : (isProd ? '❌' : '⚠️')
    console.log(`   ${symbol} ${item.name}: ${item.status}`)
  }

  if (warnings.length > 0 && !isProd) {
    for (const w of warnings) {
      console.warn(`   ⚠️ Warning: ${w}`)
    }
  }

  if (errors.length > 0) {
    console.error('\n' + '='.repeat(60))
    console.error('❌ FATAL ENVIRONMENT VALIDATION ERRORS:')
    for (const err of errors) {
      console.error(` • ${err}`)
    }
    console.error('='.repeat(60) + '\n')
    process.exit(1)
  }
}
