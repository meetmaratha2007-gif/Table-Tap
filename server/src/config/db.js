import mongoose from 'mongoose'

let mongodInstance = null

export const connectDB = async () => {
  const uri = process.env.MONGO_URI
  const isProd = process.env.NODE_ENV === 'production'
  const isPlaceholderUri = !uri || uri.includes('<username>') || uri.includes('<password>')
  const useMemoryDB = process.env.USE_MEMORY_DB === 'true'

  // 1. If MONGO_URI is a real Atlas / remote URI, ALWAYS use it
  if (!isPlaceholderUri) {
    try {
      const conn = await mongoose.connect(uri)
      console.log(`✅ MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`)
      return { conn, isMemoryDB: false }
    } catch (error) {
      console.error('\n' + '='.repeat(60))
      console.error(`❌ MONGODB CONNECTION FAILED: ${error.message}`)
      console.error('='.repeat(60))
      console.error('Please check:')
      console.error(' • Is your IP whitelisted in Atlas Network Access?')
      console.error(' • Are your username and password correct?')
      console.error(' • Does the user have readWrite permissions on the database?')
      console.error('='.repeat(60) + '\n')
      process.exit(1)
    }
  }

  // 2. In-memory database allowed ONLY when NODE_ENV !== "production" AND USE_MEMORY_DB=true
  if (!isProd && useMemoryDB) {
    console.warn('\n' + '='.repeat(68))
    console.warn('⚠️  TEMPORARY IN-MEMORY DATABASE: all data is lost when the server stops.')
    console.warn('='.repeat(68) + '\n')

    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server')
      mongodInstance = await MongoMemoryServer.create({
        instance: { launchTimeout: 30000 },
      })
      const memoryUri = mongodInstance.getUri()
      const conn = await mongoose.connect(memoryUri)
      console.log(`✅ Embedded In-Memory MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`)

      // Auto-seeding runs ONLY when in-memory database is in use
      console.log('🌱 In-memory database active: auto-seeding demo data on startup...')
      const { seedSuperadmin } = await import('../scripts/seedSuperadmin.js')
      const { seedDemo } = await import('../scripts/seedDemo.js')
      await seedSuperadmin(false)
      await seedDemo(false)
      console.log('🎉 In-memory database ready with Demo Cafe & menu items!\n')

      return { conn, isMemoryDB: true }
    } catch (err) {
      console.error('❌ Failed to start in-memory MongoDB:', err.message)
      process.exit(1)
    }
  }

  // 3. Otherwise, fail with clear instructions
  console.error('\n' + '='.repeat(60))
  console.error('❌ MONGODB CONNECTION ERROR: Invalid or missing MONGO_URI')
  console.error('='.repeat(60))
  console.error('Please configure your MongoDB Atlas connection string in server/.env:')
  console.error('MONGO_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/tabletap\n')
  console.error('Or for local development with in-memory database:')
  console.error('USE_MEMORY_DB=true in server/.env\n')
  console.error('Steps for Atlas:')
  console.error(' 1. Create a free cluster at https://www.mongodb.com/cloud/atlas')
  console.error(' 2. Add a Database User (username & password)')
  console.error(' 3. In Network Access, allow your IP (or 0.0.0.0/0 for dev)')
  console.error(' 4. Copy the connection string into server/.env')
  console.error('='.repeat(60) + '\n')
  process.exit(1)
}
