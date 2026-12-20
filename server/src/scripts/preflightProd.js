import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import mongoose from 'mongoose'
import { UPLOAD_DIR, initUploadDir } from '../utils/imageService.js'

const checks = []
const pass = (label, detail = '') => checks.push({ ok: true, label, detail })
const fail = (label, detail = '') => checks.push({ ok: false, label, detail })

async function runPreflight() {
  console.log('\n🔍 TableTap Production Preflight Check\n')

  // 1. Node version >= 20
  const major = parseInt(process.versions.node.split('.')[0], 10)
  if (major >= 20) {
    pass('Node.js Version', `v${process.versions.node}`)
  } else {
    fail('Node.js Version', `Found v${process.versions.node}; Node 20+ required in production`)
  }

  // 2. JWT_SECRET strength
  const jwt = (process.env.JWT_SECRET || '').trim()
  if (jwt.length >= 32 && !jwt.includes('super_secret_tabletap_jwt_key_2026_dev')) {
    pass('JWT_SECRET', `${jwt.length} chars (non-default)`)
  } else if (jwt.length >= 32) {
    fail('JWT_SECRET', 'Still using dev JWT_SECRET — generate a new 32+ char secret for production')
  } else {
    fail('JWT_SECRET', 'Missing or shorter than 32 characters')
  }

  // 3. CLIENT_URL & PUBLIC_APP_URL
  const clientUrl = (process.env.CLIENT_URL || '').trim()
  const publicUrl = (process.env.PUBLIC_APP_URL || '').trim()
  if (/^https:\/\/[^\s/]+/i.test(clientUrl)) {
    pass('CLIENT_URL', clientUrl)
  } else {
    fail('CLIENT_URL', `Must be live https:// frontend URL (current: "${clientUrl || 'unset'}")`)
  }

  if (/^https:\/\/[^\s/]+/i.test(publicUrl) && !publicUrl.includes('localhost')) {
    pass('PUBLIC_APP_URL', publicUrl)
  } else {
    fail('PUBLIC_APP_URL', `Must be live https:// domain for QR codes (current: "${publicUrl || 'unset'}")`)
  }

  // 4. Upload directory & demo assets
  initUploadDir()
  try {
    const probe = path.join(UPLOAD_DIR, '.preflight_write_test')
    fs.writeFileSync(probe, 'ok')
    fs.unlinkSync(probe)
    const demoDir = path.join(UPLOAD_DIR, 'demo-dishes')
    const demoFiles = fs.existsSync(demoDir) ? fs.readdirSync(demoDir).length : 0
    pass('UPLOAD_DIR', `${UPLOAD_DIR} (writable, ${demoFiles} demo assets)`)
  } catch (err) {
    fail('UPLOAD_DIR', `${UPLOAD_DIR} not writable: ${err.message}`)
  }

  // 5. MongoDB Atlas connection
  const uri = (process.env.MONGO_URI || '').trim()
  const useMemory = process.env.USE_MEMORY_DB === 'true'
  if (useMemory) {
    fail('USE_MEMORY_DB', 'Must be false in production (data is lost on restart when true)')
  } else {
    pass('USE_MEMORY_DB', 'false')
  }

  if (!uri || uri.includes('<username>') || uri.includes('<password>')) {
    fail('MONGO_URI', 'Missing or still contains placeholder values')
  } else {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
      pass('MONGO_URI', `Connected to ${mongoose.connection.host} (${mongoose.connection.name})`)
      await mongoose.connection.close()
    } catch (err) {
      fail('MONGO_URI', `Connection failed: ${err.message}`)
    }
  }

  // Print summary
  let failedCount = 0
  for (const c of checks) {
    const icon = c.ok ? '✅' : '❌'
    if (!c.ok) failedCount++
    console.log(` ${icon} ${c.label}: ${c.detail}`)
  }

  console.log('')
  if (failedCount > 0) {
    console.log(`⚠️  ${failedCount} item(s) still need production configuration before going live.\n`)
    process.exit(1)
  }

  console.log('🚀 All production preflight checks passed! Ready to deploy.\n')
}

runPreflight()
