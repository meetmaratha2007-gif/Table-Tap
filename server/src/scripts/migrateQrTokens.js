import 'dotenv/config'
import crypto from 'crypto'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import { Table } from '../models/Table.js'

export const migrateQrTokens = async (shouldExit = false) => {
  console.log('\n============================================================')
  console.log('🔄 MIGRATION: Generate QR Tokens for Tables')
  console.log('============================================================')

  try {
    // Find all tables that lack qrToken
    const tablesWithoutToken = await Table.find({
      $or: [{ qrToken: { $exists: false } }, { qrToken: null }, { qrToken: '' }],
    }).select('+qrToken')

    console.log(`Found ${tablesWithoutToken.length} table(s) needing QR token generation.`)

    let updatedCount = 0
    for (const tbl of tablesWithoutToken) {
      tbl.qrToken = crypto.randomBytes(16).toString('hex')
      tbl.qrTokenRotatedAt = new Date()
      await tbl.save()
      updatedCount++
    }

    console.log(`✅ Successfully generated QR tokens for ${updatedCount} table(s).`)
    console.log('============================================================\n')

    if (shouldExit) {
      process.exit(0)
    }
    return updatedCount
  } catch (error) {
    console.error('❌ Migration failed:', error)
    if (shouldExit) {
      process.exit(1)
    }
    throw error
  } finally {
    if (shouldExit) {
      await mongoose.connection.close()
    }
  }
}

if (process.argv[1] && process.argv[1].includes('migrateQrTokens.js')) {
  connectDB().then(() => migrateQrTokens(true))
}
