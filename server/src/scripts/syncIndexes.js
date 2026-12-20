import 'dotenv/config'
import mongoose from 'mongoose'
import {
  Category,
  Counter,
  Lead,
  MenuItem,
  Order,
  Restaurant,
  Table,
  TableSession,
  User,
} from '../models/index.js'

async function syncIndexes() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tabletap'

  console.log('🔄 Connecting to MongoDB to synchronize indexes...')
  try {
    await mongoose.connect(mongoUri)
    console.log('✅ Connected to MongoDB')

    const models = [
      { name: 'Category', model: Category },
      { name: 'Counter', model: Counter },
      { name: 'Lead', model: Lead },
      { name: 'MenuItem', model: MenuItem },
      { name: 'Order', model: Order },
      { name: 'Restaurant', model: Restaurant },
      { name: 'Table', model: Table },
      { name: 'TableSession', model: TableSession },
      { name: 'User', model: User },
    ]

    console.log('\n📊 Synchronizing Database Indexes:')
    console.log('--------------------------------------------------')

    let totalSynced = 0
    for (const { name, model } of models) {
      try {
        const result = await model.syncIndexes()
        // result contains dropped indexes or null/empty if unchanged
        const dropped = Object.keys(result || {}).length
        const existingIndexes = await model.collection.indexes()
        const indexNames = existingIndexes.map((idx) => idx.name).join(', ')
        console.log(` • ${name.padEnd(14)} : Synced (${existingIndexes.length} active indexes) [${indexNames}]`)
        if (dropped > 0) {
          console.log(`   └─ Dropped obsolete indexes: ${JSON.stringify(result)}`)
        }
        totalSynced++
      } catch (modelErr) {
        console.error(` ❌ ${name.padEnd(14)} : Error syncing indexes: ${modelErr.message}`)
      }
    }

    console.log('--------------------------------------------------')
    console.log(`🎉 Index synchronization complete: ${totalSynced}/${models.length} models processed successfully.\n`)

    await mongoose.disconnect()
    process.exit(0)
  } catch (err) {
    console.error('❌ Fatal error during index synchronization:', err.message)
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
    process.exit(1)
  }
}

syncIndexes()
