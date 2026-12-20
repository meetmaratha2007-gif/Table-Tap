import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { User } from '../models/User.js'
import { validatePasswordPolicy } from '../utils/passwordPolicy.js'

dotenv.config()

async function resetSuperadminPassword() {
  const newPassword = process.env.SUPERADMIN_NEW_PASSWORD
  if (!newPassword || !newPassword.trim()) {
    console.error('Error: SUPERADMIN_NEW_PASSWORD environment variable is missing')
    process.exit(1)
  }

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tabletap'

  try {
    await mongoose.connect(mongoUri)

    const superadmin = await User.findOne({ role: 'superadmin' })
    if (!superadmin) {
      console.error('Error: Superadmin user not found')
      await mongoose.disconnect()
      process.exit(1)
    }

    const policyCheck = validatePasswordPolicy(newPassword, superadmin.email)
    if (!policyCheck.valid) {
      console.error(`Error: ${policyCheck.message}`)
      await mongoose.disconnect()
      process.exit(1)
    }

    const passwordHash = await User.hashPassword(newPassword)
    superadmin.passwordHash = passwordHash
    superadmin.passwordChangedAt = new Date()
    await superadmin.save()

    await mongoose.disconnect()
    console.log('Superadmin password updated')
    process.exit(0)
  } catch (err) {
    console.error(`Error: ${err.message}`)
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
    process.exit(1)
  }
}

resetSuperadminPassword()
