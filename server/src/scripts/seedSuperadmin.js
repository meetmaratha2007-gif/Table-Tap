import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import { User } from '../models/User.js'
import { isBlockedPassword } from '../utils/passwordPolicy.js'

export const seedSuperadmin = async (shouldExit = false) => {
  const email = process.env.SUPERADMIN_EMAIL
  const password = process.env.SUPERADMIN_PASSWORD

  if (!email || !password) {
    console.error('\n❌ ERROR: SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD must be defined in .env')
    console.error('Please configure them in server/.env\n')
    if (shouldExit) process.exit(1)
    throw new Error('SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD must be defined in .env')
  }

  if (password.length < 8) {
    console.error('\n❌ ERROR: SUPERADMIN_PASSWORD must be at least 8 characters long\n')
    if (shouldExit) process.exit(1)
    throw new Error('SUPERADMIN_PASSWORD must be at least 8 characters long')
  }

  if (isBlockedPassword(password)) {
    console.warn('⚠️  Security Warning: SUPERADMIN_PASSWORD is in the common password blocklist.')
  }

  try {
    const normalizedEmail = email.toLowerCase().trim()
    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { role: 'superadmin' }],
    })

    if (existing) {
      console.log(`ℹ️ Superadmin user already exists: ${existing.email}`)
      if (shouldExit) process.exit(0)
      return
    }

    const passwordHash = await User.hashPassword(password)

    const superadmin = await User.create({
      name: 'Super Admin',
      email: normalizedEmail,
      passwordHash,
      role: 'superadmin',
      restaurantId: null, // superadmin is cross-tenant
      isActive: true,
    })

    console.log(`✅ Superadmin created: ${superadmin.email}`)
    if (shouldExit) process.exit(0)
  } catch (error) {
    console.error('❌ Failed to seed superadmin:', error.message)
    if (shouldExit) process.exit(1)
  } finally {
    if (shouldExit) {
      await mongoose.connection.close()
    }
  }
}

// Only run automatically when executed directly as CLI script
if (process.argv[1] && process.argv[1].includes('seedSuperadmin.js')) {
  connectDB().then(() => seedSuperadmin(true))
}
